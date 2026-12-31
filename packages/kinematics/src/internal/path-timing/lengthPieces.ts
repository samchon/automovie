import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILengthTable } from "./ILengthTable";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { JERK_CLOSENESS } from "./JERK_CLOSENESS";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { bernsteinCoefficients } from "./bernsteinCoefficients";
import { firstSlope } from "./firstSlope";
import { knotSeconds } from "./knotSeconds";
import { placeAtLength } from "./placeAtLength";
import { refusePath } from "./refusePath";
import { slopeAt } from "./slopeAt";
import { trackPiece } from "./trackPiece";

/** Shares of a piece at which its speed and acceleration are compared. */
const PROBES: readonly number[] = [
  0,
  (1 - 1 / Math.sqrt(3)) / 2,
  0.5,
  (1 + 1 / Math.sqrt(3)) / 2,
  1,
];

/**
 * Write a course over the length of a way as cubics of its parameter.
 *
 * Every piece has the place and the speed of the course at both ends and lies in one
 * piece of the way, because the change of its slope may jump between two. It is halved until
 * its speed and acceleration along the length miss those of the course by less than the
 * closeness, a share of their limits, over the whole piece. A limit of the change of
 * acceleration has to be kept as well, along a way that bends at the probes. A very short
 * piece has the derivatives of the course at its begin.
 *
 * @param law The length over the seconds.
 */
export function lengthPieces(
  track: ITimingTrack,
  table: ILengthTable,
  limits: IStraightLimits,
  law: ITimingPieces,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingPieces> {
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue, writeCubicPiece }: typeof AutoMovieGeometryCubicPieceOperations =
    AutoMovieGeometryCubicPieceOperations;
  const cellCount: number = law.times.length - 1;
  const wanted: Float64Array = new Float64Array(4);
  let top: number = 0;
  let minSpan: number = Infinity;
  for (let cell: number = 0; cell < cellCount; ++cell) {
    const base: number = 4 * cell;
    const span: number = law.times[cell + 1]! - law.times[cell]!;
    if (span > 0 && span < minSpan) minSpan = span;
    wanted[0] = law.coefficients[base]!;
    wanted[1] = law.coefficients[base + 1]!;
    wanted[2] = law.coefficients[base + 2]!;
    wanted[3] = law.coefficients[base + 3]!;
    const peak: number = cubicRange(
      wanted,
      0,
      0,
      span,
      1,
    ).greatest;
    if (peak > top) top = peak;
  }
  const pull: number = Math.min(limits.gain, limits.braking);
  const times: number[] = [0];
  const coefficients: number[] = [];
  const cubic: Float64Array = new Float64Array(4);
  const totalDuration: number = law.times[cellCount]!;
  const cutTolerance: number = Math.min(
    tolerance * 0.1,
    totalDuration * SHORT_PIECE * 0.01,
  );
  const cutsOf = knotSeconds(table, cutTolerance > 0 ? cutTolerance : undefined);
  const speedAllowance: number = LENGTH_CLOSENESS * top;
  const pullAllowance: number = LENGTH_CLOSENESS * pull;
  const jerkLimit: number = limits.jerk * (1 - JERK_CLOSENESS);
  const cellSpan: number = minSpan < Infinity ? minSpan : totalDuration;
  const pieceSpan: number = Math.min(
    cellSpan,
    totalDuration / Math.max(table.pieces.length, 1),
  );
  const jerkSpan: number = pieceSpan / 8;
  const placeTolerance: number | undefined = (() => {
    if (tolerance <= 0) return undefined;
    let cap: number = 0.01 * tolerance * (top > 0 ? top : 1);
    if (speedAllowance > 0 && pieceSpan > 0)
      cap = Math.min(cap, 1e-4 * speedAllowance * pieceSpan);
    if (pullAllowance > 0 && pieceSpan > 0)
      cap = Math.min(cap, 1e-4 * pullAllowance * pieceSpan * pieceSpan);
    if (limits.jerk < Infinity && limits.jerk > 0 && jerkSpan > 0)
      cap = Math.min(
        cap,
        1e-5 * JERK_CLOSENESS * limits.jerk * jerkSpan * jerkSpan * jerkSpan,
      );
    return cap > 0 && cap < Infinity ? cap : undefined;
  })();
  // A shared end has one inverse, even when the next cubic gives it another rate.
  let previous: { readonly length: number; readonly at: ReturnType<typeof placeAtLength> } | undefined;
  let visits: number = 0;
  for (let cell: number = 0; cell < cellCount; ++cell) {
    const base: number = 4 * cell;
    wanted[0] = law.coefficients[base]!;
    wanted[1] = law.coefficients[base + 1]!;
    wanted[2] = law.coefficients[base + 2]!;
    wanted[3] = law.coefficients[base + 3]!;
    const begin: number = law.times[cell]!;
    type End = readonly [place: number, rate: number];
    const cuts: readonly number[] = cutsOf(wanted, law.times[cell + 1]! - begin);
    const open: [number, number, number, number, number, End?, End?][] = [];
    for (let idx: number = cuts.length - 2; idx >= 0; --idx)
      open.push([cuts[idx]!, cuts[idx + 1]!, 0, Infinity, 0]);
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      ++visits;
      const [from, to, depth, parentMiss, stall, low, high] = next;
      const ends: readonly [End, End] = [low ?? at(from), high ?? at(to)];
      const part: number = trackPiece(
        track.knots,
        (ends[0][0] + ends[1][0]) / 2,
      );
      const time: number = to - from;
      const [begins, rate]: readonly [number, number] = ends[0];
      if (time > SHORT_PIECE * totalDuration)
        writeCubicPiece(cubic, 0, time, begins, rate, ...ends[1]);
      else {
        const [slope, change, bend] = slopeAt(track, part, begins);
        const push: number = (cubicAcceleration(wanted, 0, from) -
          change * (rate * rate)) /
          slope;
        cubic.set([
          begins,
          rate,
          push / 2,
          (6 * wanted[3]! - 3 * change * rate * push - bend * rate * (rate * rate)) / (6 * slope),
        ]);
      }
      const worstMiss: number = certifyLengthPiece(
        track,
        part,
        cubic,
        wanted,
        from,
        time,
        speedAllowance,
        pullAllowance,
        limits.jerk,
        jerkLimit,
      );
      if (worstMiss === 0) {
        times.push(begin + to);
        coefficients.push(cubic[0]!, cubic[1]!, cubic[2]!, cubic[3]!);
        continue;
      }
      const nextStall: number =
        time <= SHORT_PIECE * totalDuration && worstMiss >= parentMiss * 0.5
          ? stall + 1
          : 0;
      const middle: number = (from + to) / 2;
      if (
        depth === HALVINGS ||
        nextStall >= MAX_STALL ||
        visits >= MAX_SUBDIVISIONS ||
        times.length >= MAX_PIECES ||
        middle <= from ||
        middle >= to
      )
        return refusePath({
          kind: "undecided",
          value: ends[0][0],
          expected: "A way whose length changes evenly with the parameter",
          reason: `Near ${Number(ends[0][0].toPrecision(6))} the way almost stops to follow its parameter, and no piece of a timing is short enough to keep the limits there.`,
          fix: "Lay the way over its own length, or let it rest at that place.",
        });
      const split: End = at(middle);
      open.push(
        [middle, to, depth + 1, worstMiss, nextStall, split, ends[1]],
        [from, middle, depth + 1, worstMiss, nextStall, ends[0], split],
      );
    }

    function at(second: number): End {
      const length: number = cubicValue(wanted, 0, second);
      if (previous === undefined || !Object.is(length, previous.length))
        previous = {
          length,
          at: placeAtLength(track, table, length, placeTolerance),
        };
      const [place, piece] = previous.at;
      return [
        place,
        cubicRate(wanted, 0, second) / firstSlope(track, piece, place),
      ];
    }
  }
  return { success: true, value: { times, coefficients } };
}

/** Maximum Bernstein de Casteljau certificate splits before requiring a cubic refit. */
const CERT_SPLITS = 6;

/** Multiply two power-basis polynomials. */
function polyMul(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i: number = 0; i < a.length; ++i) {
    const ai: number = a[i]!;
    if (ai === 0) continue;
    for (let j: number = 0; j < b.length; ++j) out[i + j]! += ai * b[j]!;
  }
  return out;
}

/**
 * Outward rounding pad for a power-basis polynomial evaluated over [0, 1].
 *
 * A difference takes the pads of both of its sides, because it can be far smaller than their rounding.
 */
function polyPad(terms: readonly number[], factor: number = 64): number {
  let sum: number = 0;
  for (let i: number = 0; i < terms.length; ++i) sum += Math.abs(terms[i]!);
  return factor * Number.EPSILON * sum;
}

/**
 * Split a Bernstein polynomial at midpoint 0.5 via de Casteljau's algorithm.
 *
 * Half of a sum is rounded once, and {@link polyPad} counts on that. The split of Geometry goes to any
 * share and rounds the difference of two controls as well, which this pad does not cover.
 */
function splitBernstein(
  b: readonly number[],
): readonly [left: readonly number[], right: readonly number[]] {
  const n: number = b.length;
  const work: number[] = b.slice();
  const left: number[] = new Array<number>(n);
  const right: number[] = new Array<number>(n);
  left[0] = work[0]!;
  right[n - 1] = work[n - 1]!;
  for (let r: number = 1; r < n; ++r) {
    for (let i: number = 0; i < n - r; ++i)
      work[i] = 0.5 * (work[i]! + work[i + 1]!);
    left[r] = work[0]!;
    right[n - 1 - r] = work[n - 1 - r]!;
  }
  return [left, right];
}

/**
 * Certify `|P(tau)| <= limit` over all `tau in [0, 1]` using outward Bernstein bounds
 * and de Casteljau certificate subdivision before forcing a cubic refit.
 *
 * Returns `0` if certified everywhere on `[0, 1]`, or a miss ratio `> 0` if violated
 * or unresolved within `CERT_SPLITS`.
 */
function certifyBernsteinAbs(
  b: readonly number[],
  pad: number,
  limit: number,
  depth: number = 0,
): number {
  let maxAbs: number = 0;
  for (let i: number = 0; i < b.length; ++i) {
    const v: number = Math.abs(b[i]!);
    if (v > maxAbs) maxAbs = v;
  }
  if (maxAbs + pad <= limit) return 0;
  // Endpoint values of a Bernstein polynomial are exact function values!
  const endMiss: number = Math.max(Math.abs(b[0]!), Math.abs(b[b.length - 1]!));
  if (endMiss > limit) return limit > 0 ? endMiss / limit : Infinity;
  // If all coefficients share the same sign and exceed limit strictly, the whole sub-interval violates.
  let minVal: number = b[0]!;
  let maxVal: number = b[0]!;
  for (let i: number = 1; i < b.length; ++i) {
    const v: number = b[i]!;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  if (minVal > limit) return limit > 0 ? minVal / limit : Infinity;
  if (-maxVal > limit) return limit > 0 ? -maxVal / limit : Infinity;
  if (depth >= CERT_SPLITS) return limit > 0 ? (maxAbs + pad) / limit : Infinity;
  const [left, right] = splitBernstein(b);
  const missL: number = certifyBernsteinAbs(left, pad, limit, depth + 1);
  if (missL > 0) return missL;
  return certifyBernsteinAbs(right, pad, limit, depth + 1);
}

/** Certify `P(tau) <= 0` over all `tau in [0, 1]` using outward Bernstein bounds. */
function certifyBernsteinNonPositive(
  b: readonly number[],
  pad: number,
  depth: number = 0,
): boolean {
  let maxVal: number = b[0]!;
  let minVal: number = b[0]!;
  for (let i: number = 1; i < b.length; ++i) {
    const v: number = b[i]!;
    if (v > maxVal) maxVal = v;
    if (v < minVal) minVal = v;
  }
  if (maxVal + pad <= 0) return true;
  if (b[0]! > 0 || b[b.length - 1]! > 0 || minVal > 0) return false;
  if (depth >= CERT_SPLITS) return false;
  const [left, right] = splitBernstein(b);
  return (
    certifyBernsteinNonPositive(left, pad, depth + 1) &&
    certifyBernsteinNonPositive(right, pad, depth + 1)
  );
}

/**
 * Certify that the acceleration along a way that bends misses that of the course by no more
 * than the allowance anywhere in a piece.
 *
 * All terms are polynomials of the share of the piece. The slope `L` is the root of `square`,
 * so the acceleration times `L` is `M = square * push + halfChange * rateSquare`. The parabola
 * `l` through three slopes misses `L` by at most `d`, the greatest `|square - l * l|` over the
 * least `l`. So the allowance `e` is kept where `|M - l * wanted| <= e * l - d * (e + |wanted|)`.
 */
function certifyAlongAcceleration(props: {
  /** Squared slope of the way. */
  readonly square: readonly number[];

  /** Half the change of the squared slope with the parameter. */
  readonly halfChange: readonly number[];

  /** Squared rate of the parameter. */
  readonly rateSquare: readonly number[];

  /** Second derivative of the parameter over the seconds. */
  readonly push: readonly [number, number];

  /** Acceleration of the course. */
  readonly wanted: readonly [number, number];

  /** Slopes at the begin, the middle and the end. */
  readonly slopes: readonly [number, number, number];

  /** Greatest miss of the acceleration, finite. */
  readonly allowance: number;
}): boolean {
  const { square, wanted, allowance } = props;
  const [first, middle, last]: readonly [number, number, number] = props.slopes;
  const slope: readonly number[] = [
    first,
    4 * middle - 3 * first - last,
    2 * (first + last) - 4 * middle,
  ];
  const least: number = Math.min(...bernsteinCoefficients(slope));
  if (least <= 0) return false;
  const slopeSquare: readonly number[] = polyMul(slope, slope);
  const gap: number[] = square.slice();
  for (let i: number = 0; i < slopeSquare.length; ++i) gap[i]! -= slopeSquare[i]!;
  const gapPad: number = polyPad(square) + polyPad(slopeSquare);
  const miss: number =
    (Math.max(...bernsteinCoefficients(gap).map(Math.abs)) + gapPad) / least;

  const pushed: readonly number[] = polyMul(square, props.push);
  const turned: readonly number[] = polyMul(props.halfChange, props.rateSquare);
  const asked: readonly number[] = polyMul(slope, wanted);
  const above: number[] = pushed.map((one, i) => one + turned[i]!);
  for (let i: number = 0; i < asked.length; ++i) above[i]! -= asked[i]!;
  const below: number[] = above.map((one) => -one);
  const greatest: number = Math.max(Math.abs(wanted[0]), Math.abs(wanted[0] + wanted[1]));
  for (let i: number = 0; i < slope.length; ++i) {
    const room: number =
      allowance * slope[i]! - (i === 0 ? miss * (allowance + greatest) : 0);
    above[i]! -= room;
    below[i]! -= room;
  }
  const pad: number = polyPad(pushed) + polyPad(turned) + polyPad(asked);
  return certifyBernsteinNonPositive(bernsteinCoefficients(above), pad) &&
    certifyBernsteinNonPositive(bernsteinCoefficients(below), pad);
}

/**
 * Tell by how much a piece misses the speed, acceleration and jerk of the course, 0 where it
 * keeps all three (#8145).
 *
 * A number and a way of one constant slope are bounded over the whole piece by the Bernstein
 * coefficients of their errors. So are the speed and the acceleration along a way that bends.
 * The jerk along that is compared at {@link PROBES} only.
 *
 * A piece passes a knot of the way by the rounding of its cut and by less than twice the allowed
 * miss of the speed over its time. The law of its own piece of the way goes on there.
 */
function certifyLengthPiece(
  track: ITimingTrack,
  part: number,
  cubic: Float64Array,
  wanted: Float64Array,
  from: number,
  time: number,
  speedAllowance: number,
  pullAllowance: number,
  jerkCap: number,
  jerkLimit: number,
): number {
  const { cubicAcceleration, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const h: number = time;
  const h2: number = h * h;
  const h3: number = h2 * h;
  const knot: number = track.knots[part]!;
  // Local parameter u(tau) = p(h * tau) - knot on tau in [0, 1].
  const uPoly: readonly number[] = [
    cubic[0]! - knot,
    cubic[1]! * h,
    cubic[2]! * h2,
    cubic[3]! * h3,
  ];
  // Parameter rate p'(h * tau) on tau in [0, 1].
  const pRate: readonly number[] = [
    cubic[1]!,
    2 * cubic[2]! * h,
    3 * cubic[3]! * h2,
  ];
  // Wanted length rate w'(from + h * tau) on tau in [0, 1].
  const w1: number = wanted[1]! + 2 * wanted[2]! * from + 3 * wanted[3]! * from * from;
  const w2: number = wanted[2]! + 3 * wanted[3]! * from;
  const w3: number = wanted[3]!;
  const wRate: readonly number[] = [w1, 2 * w2 * h, 3 * w3 * h2];
  const at: number = 4 * part;

  // Scalar track (`!track.along`): exact degree-<=8 Bernstein polynomial residual S(tau) - w'(tau).
  if (!track.along && h > 0) {
    const q1: number = track.cubics[at + 1]!;
    const q2: number = track.cubics[at + 2]!;
    const q3: number = track.cubics[at + 3]!;
    let sPoly: number[];
    if (q2 === 0 && q3 === 0) {
      // Exact affine scalar track: zero interior probes, degree <= 2!
      sPoly = [q1 * pRate[0]!, q1 * pRate[1]!, q1 * pRate[2]!];
    } else {
      const u2Poly = polyMul(uPoly, uPoly);
      const qPrime: number[] = new Array<number>(7).fill(0);
      qPrime[0] = q1;
      for (let i: number = 0; i < uPoly.length; ++i) qPrime[i]! += 2 * q2 * uPoly[i]!;
      for (let i: number = 0; i < u2Poly.length; ++i) qPrime[i]! += 3 * q3 * u2Poly[i]!;
      sPoly = polyMul(qPrime, pRate);
    }
    const evPoly: number[] = sPoly.slice();
    for (let i: number = 0; i < wRate.length; ++i) evPoly[i]! -= wRate[i]!;
    const bv = bernsteinCoefficients(evPoly);
    const evPad: number = polyPad(sPoly) + polyPad(wRate);
    const speedMiss: number = certifyBernsteinAbs(bv, evPad, speedAllowance);
    if (speedMiss > 0) return speedMiss;

    // Exact Bernstein derivative for acceleration residual: (deg / h) * (bv[i+1] - bv[i]).
    const degV: number = bv.length - 1;
    const ba: number[] = new Array<number>(degV);
    for (let i: number = 0; i < degV; ++i) ba[i] = (degV / h) * (bv[i + 1]! - bv[i]!);
    const eaPad: number = (2 * degV / h) * evPad;
    const pullMiss: number = certifyBernsteinAbs(ba, eaPad, pullAllowance);
    if (pullMiss > 0) return pullMiss;

    if (jerkCap < Infinity) {
      const bs = bernsteinCoefficients(sPoly);
      const sPad: number = polyPad(sPoly);
      const degS: number = bs.length - 1;
      if (degS >= 2) {
        const bj: number[] = new Array<number>(degS - 1);
        const scaleJ: number = (degS * (degS - 1)) / h2;
        for (let i: number = 0; i < bj.length; ++i)
          bj[i] = scaleJ * (bs[i + 2]! - 2 * bs[i + 1]! + bs[i]!);
        const jerkPad: number = 4 * scaleJ * sPad;
        const jerkMiss: number = certifyBernsteinAbs(bj, jerkPad, jerkLimit);
        if (jerkMiss > 0) return jerkMiss;
      }
    }
    return 0;
  }

  // Vector track (`track.along`): affine fast-path (zero probes) or squared-speed Bernstein + interval bounds.
  if (track.along && h > 0) {
    const c0: number = track.cubics[at]!;
    const c1: number = track.cubics[at + 1]!;
    const c2: number = track.cubics[at + 2]!;
    const c3: number = track.cubics[at + 3]!;
    const q0: number = track.squares[part]!;
    if (c0 === 0 && c1 === 0 && c2 === 0 && c3 === 0 && q0 > 0) {
      // Exact constant-speed vector track piece: zero interior `slopeAt` probes!
      const L: number = Math.sqrt(q0);
      const sPoly: readonly number[] = [L * pRate[0]!, L * pRate[1]!, L * pRate[2]!];
      const evPoly: readonly number[] = [
        sPoly[0]! - wRate[0]!,
        sPoly[1]! - wRate[1]!,
        sPoly[2]! - wRate[2]!,
      ];
      const bv = bernsteinCoefficients(evPoly);
      const evPad: number = polyPad(sPoly) + polyPad(wRate);
      const speedMiss: number = certifyBernsteinAbs(bv, evPad, speedAllowance);
      if (speedMiss > 0) return speedMiss;
      const ba: readonly number[] = [
        (2 / h) * (bv[1]! - bv[0]!),
        (2 / h) * (bv[2]! - bv[1]!),
      ];
      const pullMiss: number = certifyBernsteinAbs(ba, (4 / h) * evPad, pullAllowance);
      if (pullMiss > 0) return pullMiss;
      if (jerkCap < Infinity) {
        const jVal: number = Math.abs(6 * L * cubic[3]!);
        if (jVal > jerkLimit) return jerkLimit > 0 ? jVal / jerkLimit : Infinity;
      }
      return 0;
    }

    // General curved vector track: first check endpoints & interior probes for fast rejection,
    // then certify squared speed Q(u) * p'^2 <= (w' + speedAllowance)^2 and >= (w' - speedAllowance)^2!
    let worstMiss: number = 0;
    for (let p: number = 0; p < PROBES.length; ++p) {
      const second: number = PROBES[p]! * h;
      const [slope, change, bend] = slopeAt(track, part, cubicValue(cubic, 0, second));
      const r: number = cubicRate(cubic, 0, second);
      const push: number = cubicAcceleration(cubic, 0, second);
      const speedErr: number = Math.abs(slope * r - cubicRate(wanted, 0, from + second));
      if (speedErr > speedAllowance) {
        const ratio: number = speedAllowance > 0 ? speedErr / speedAllowance : Infinity;
        if (ratio > worstMiss) worstMiss = ratio;
      }
      const pullErr: number = Math.abs(slope * push + change * (r * r) - cubicAcceleration(wanted, 0, from + second));
      if (pullErr > pullAllowance) {
        const ratio: number = pullAllowance > 0 ? pullErr / pullAllowance : Infinity;
        if (ratio > worstMiss) worstMiss = ratio;
      }
      if (jerkCap < Infinity) {
        const jerkErr: number = Math.abs(6 * slope * cubic[3]! + 3 * change * r * push + bend * r * (r * r));
        if (jerkErr > jerkLimit) {
          const ratio: number = jerkLimit > 0 ? jerkErr / jerkLimit : Infinity;
          if (ratio > worstMiss) worstMiss = ratio;
        }
      }
    }
    if (worstMiss > 0) return worstMiss;

    // Exact squared-speed Bernstein certificate: Q(u(tau)) * p'(tau)^2 <= (w'(tau) + speedAllowance)^2.
    const u2 = polyMul(uPoly, uPoly);
    const u3 = polyMul(u2, uPoly);
    const u4 = polyMul(u2, u2);
    const qPoly: number[] = new Array<number>(13).fill(0);
    qPoly[0] = q0;
    for (let i: number = 0; i < uPoly.length; ++i) qPoly[i]! += 2 * c0 * uPoly[i]!;
    for (let i: number = 0; i < u2.length; ++i) qPoly[i]! += 2 * c1 * u2[i]!;
    for (let i: number = 0; i < u3.length; ++i) qPoly[i]! += 2 * c2 * u3[i]!;
    for (let i: number = 0; i < u4.length; ++i) qPoly[i]! += 2 * c3 * u4[i]!;
    const pRate2 = polyMul(pRate, pRate);
    const s2Poly = polyMul(qPoly, pRate2);
    const wPlus: readonly number[] = [wRate[0]! + speedAllowance, wRate[1]!, wRate[2]!];
    const upper2 = polyMul(wPlus, wPlus);
    const diffHi: number[] = s2Poly.slice();
    for (let i: number = 0; i < upper2.length; ++i) diffHi[i]! -= upper2[i]!;
    if (!certifyBernsteinNonPositive(bernsteinCoefficients(diffHi), polyPad(s2Poly, 256) + polyPad(upper2, 256)))
      return 1.01;
    // Lower speed bound when w'(tau) - speedAllowance >= 0 on the whole piece.
    const wMinus: readonly number[] = [wRate[0]! - speedAllowance, wRate[1]!, wRate[2]!];
    const wMinusBern = bernsteinCoefficients(wMinus);
    if (wMinusBern[0]! > 0 && wMinusBern[1]! > 0 && wMinusBern[2]! > 0) {
      const lower2 = polyMul(wMinus, wMinus);
      const diffLo: number[] = s2Poly.map((v) => -v);
      for (let i: number = 0; i < lower2.length; ++i) diffLo[i]! += lower2[i]!;
      if (!certifyBernsteinNonPositive(bernsteinCoefficients(diffLo), polyPad(s2Poly, 256) + polyPad(lower2, 256)))
        return 1.01;
    }
    // Without a limit of the acceleration there is nothing to keep.
    if (pullAllowance === Infinity) return 0;
    const halfChange: number[] = new Array<number>(10).fill(0);
    halfChange[0] = c0;
    for (let i: number = 0; i < uPoly.length; ++i) halfChange[i]! += 2 * c1 * uPoly[i]!;
    for (let i: number = 0; i < u2.length; ++i) halfChange[i]! += 3 * c2 * u2[i]!;
    for (let i: number = 0; i < u3.length; ++i) halfChange[i]! += 4 * c3 * u3[i]!;
    return certifyAlongAcceleration({
      square: qPoly,
      halfChange,
      rateSquare: pRate2,
      push: [2 * cubic[2]!, 6 * cubic[3]! * h],
      wanted: [2 * w2, 6 * w3 * h],
      slopes: [
        firstSlope(track, part, cubicValue(cubic, 0, 0)),
        firstSlope(track, part, cubicValue(cubic, 0, h / 2)),
        firstSlope(track, part, cubicValue(cubic, 0, h)),
      ],
      allowance: pullAllowance,
    }) ? 0 : 1.01;
  }

  // A piece without a duration has one instant.
  const [slope, change, bend] = slopeAt(track, part, cubicValue(cubic, 0, 0));
  const r: number = cubicRate(cubic, 0, 0);
  const push: number = cubicAcceleration(cubic, 0, 0);
  const missOf = (miss: number, allowance: number): number =>
    miss <= allowance ? 0 : allowance > 0 ? miss / allowance : Infinity;
  return Math.max(
    missOf(Math.abs(slope * r - cubicRate(wanted, 0, from)), speedAllowance),
    missOf(Math.abs(slope * push + change * (r * r) - cubicAcceleration(wanted, 0, from)), pullAllowance),
    jerkCap < Infinity
      ? missOf(Math.abs(6 * slope * cubic[3]! + 3 * change * r * push + bend * r * (r * r)), jerkLimit)
      : 0,
  );
}

/** Greatest number of times a piece is halved. */
const HALVINGS = 20;

/** Consecutive non-improving halvings before concluding a near-singular slope stalls. */
const MAX_STALL = 3;

/** Cap on output pieces so near-singular inverse slopes cannot explode to 2^HALVINGS. */
const MAX_PIECES = 16384;

/** Cap on total subdivision attempts across a timing law. */
const MAX_SUBDIVISIONS = 32768;

/**
 * Longest piece that is written from the derivatives at its begin, a share of the time.
 *
 * Places have rounding, which a division by the third power of a shorter time would blow
 * up. What such a piece misses at its end grows by the fourth power and is below rounding.
 */
const SHORT_PIECE = 1e-4;
