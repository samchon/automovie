import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** Greatest number of passes read of a cycle. Each forgets the one before it by a constant part. */
const PASSES: number = 256;

/**
 * Find how a mass goes over places that bear it, so that it never runs away from them.
 *
 * Over a load at `p` its acceleration is `w^2 (c - p)`, and in the air it goes on evenly. The part
 * of the movement that grows is known from what comes later, and the part that fades from what was
 * before. So one pass backward carries a condition `a c + b c' = d` from the end to the begin of
 * each piece, and one pass forward writes the pieces. Each has two exponentials beside its load.
 *
 * @reference Englsberger, J., Ott, C. and Albu-Schäffer, A. (2015). Three-Dimensional Bipedal
 *   Walking Control Based on Divergent Component of Motion. IEEE Transactions on Robotics 31(2).
 * @param begin Where the mass is at the begin. In a cycle it is the first guess.
 * @param end What `c + c' / w` has to be at the end.
 * @param closes How the next pass of a cycle lies to this one, or `null`.
 * @param close Metres below which two places are one.
 * @returns For each piece where the mass is at some seconds since its begin.
 */
export function solveMassLean(
  pieces: readonly IPiece[],
  begin: Vector,
  end: Vector,
  closes: ICycle | null,
  close: number,
): readonly ((seconds: number) => IMassPoint)[] {
  const last: IPiece = pieces[pieces.length - 1]!;
  // One transfer serves both boundary passes and the endpoints of the written curve.
  // Beyond wT = 1 use the bounded exponential form even when reading near the start.
  const short = pieces.map((piece) =>
    piece.load && piece.speed * piece.seconds <= 1 ? shortFlow(piece, piece.seconds) : null,
  );
  // What a longer piece keeps of its begin at its end, and the steady movement at both.
  const long = pieces.map((piece, index) =>
    piece.load && !short[index]
      ? {
          fades: AutoMovieGeometryMath.exp(-piece.speed * piece.seconds),
          first: readLoad(piece, 0),
          ended: readLoad(piece, piece.seconds),
        }
      : null,
  );
  let after: ICondition = { a: 1, b: 1 / last.speed, d: end };
  let conditions: readonly ICondition[] = goBack(after);
  let place: Vector = begin;
  if (closes) {
    // Closed-form 1-pass cyclic fixed point (Englsberger et al. 2015):
    // 1. The ratio `b*` that one cycle leaves as it is (independent of vector `d`).
    const bStar: number = settledRatio() ?? after.b;
    // 2. With `b*` fixed, `goBack({ a: 1, b: b*, d: dEnd })` is affine: `d0 = alpha * dEnd + dConst`,
    //    and cycle closure is `dEnd = R * d0 + shift` => `(I - alpha * R) * d0 = alpha * shift + dConst`.
    const { alpha, dConst } = goBackAffine(bStar);
    const r0: Vector = closes.turn({ x: 1, y: 0, z: 0 });
    const r1: Vector = closes.turn({ x: 0, y: 1, z: 0 });
    const r2: Vector = closes.turn({ x: 0, y: 0, z: 1 });
    const d0: Vector | null = solve3x3(
      1 - alpha * r0.x, -alpha * r1.x, -alpha * r2.x,
      -alpha * r0.y, 1 - alpha * r1.y, -alpha * r2.y,
      -alpha * r0.z, -alpha * r1.z, 1 - alpha * r2.z,
      alpha * closes.shift.x + dConst.x,
      alpha * closes.shift.y + dConst.y,
      alpha * closes.shift.z + dConst.z,
    );
    if (d0 !== null) {
      after = { a: 1, b: bStar, d: V.add(closes.turn(d0), closes.shift) };
      conditions = goBack(after);
      // 3. With `conditions` fixed, `ended(place) = beta * place + pConst`,
      //    and cycle closure is `R * place + shift = ended(place)` => `(R - beta * I) * place = pConst - shift`.
      const zeroEnd: Vector = goOnEnd({ x: 0, y: 0, z: 0 });
      const unitEnd: Vector = goOnEnd({ x: 1, y: 0, z: 0 });
      const beta: number = unitEnd.x - zeroEnd.x;
      const solvedPlace: Vector | null = solve3x3(
        r0.x - beta, r1.x, r2.x,
        r0.y, r1.y - beta, r2.y,
        r0.z, r1.z, r2.z - beta,
        zeroEnd.x - closes.shift.x,
        zeroEnd.y - closes.shift.y,
        zeroEnd.z - closes.shift.z,
      );
      if (solvedPlace !== null) {
        const written = goOn(solvedPlace);
        const ended: Vector = written[written.length - 1]!(last.seconds).place;
        const next: Vector = closes.back(V.subtract(ended, closes.shift));
        if (V.distance(next, solvedPlace) <= close && V.distance(conditions[0]!.d, d0) <= close)
          return written;
        place = solvedPlace;
      }
    }
  }
  let written = goOn(place);
  for (let pass: number = 0; closes && pass < PASSES; ++pass) {
    const { a, b, d }: ICondition = conditions[0]!;
    after = { a, b, d: V.addScaled(closes.turn(d), closes.shift, a) };
    conditions = goBack(after);
    const ended: Vector = written[written.length - 1]!(last.seconds).place;
    const next: Vector = closes.back(V.subtract(ended, closes.shift));
    const settled: boolean = V.distance(next, place) <= close && V.distance(conditions[0]!.d, d) <= close;
    place = next;
    written = goOn(place);
    if (settled) break;
  }
  return written;

  /**
   * The ratio `b / a` that one cycle backward leaves as it is, or `null` where no load bears it.
   *
   * Each piece turns `(a, b)` by a matrix without an entry below 0, so a cycle turns the ratio `r` to
   * `(p + q r) / (s + t r)`. Only the positive root of `t r^2 + (s - q) r - p = 0` draws others in.
   */
  function settledRatio(): number | null {
    let unit: readonly [a: number, b: number] = [1, 0];
    let other: readonly [a: number, b: number] = [0, 1];
    for (let index: number = pieces.length - 1; index >= 0; --index) {
      const { seconds, speed, kept } = pieces[index]!;
      const [flow, far] = [short[index], long[index]];
      const carry = ([a, b]: readonly [number, number]): readonly [number, number] => {
        if (flow) return carryBack(a, b, flow);
        if (!far) return [a, b + a * seconds];
        const square: number = far.fades * far.fades;
        return [a * (1 + square) + b * speed * (1 - square), (a * (1 - square)) / speed + b * (1 + square)];
      };
      const [one, two] = [carry(unit), carry(other)];
      // Only the ratio counts, so no number grows with the length of the cycle.
      const size: number = 1 / Math.max(...one, ...two);
      const joined: number = index > 0 ? kept * size : size;
      unit = [one[0] * joined, one[1] * size];
      other = [two[0] * joined, two[1] * size];
    }
    const [s, p] = unit;
    const [t, q] = other;
    if (t === 0) return null;
    const half: number = (s - q) / 2;
    const root: number = Math.sqrt(half * half + t * p);
    return half > 0 ? p / (half + root) : (root - half) / t;
  }

  /** Compute affine map `d0 = alpha * dEnd + dConst` at settled `bStar`. */
  function goBackAffine(finalB: number): { readonly alpha: number; readonly dConst: Vector } {
    let a: number = 1;
    let b: number = finalB;
    let alpha: number = 1;
    let d: Vector = { x: 0, y: 0, z: 0 };
    for (let index: number = pieces.length - 1; index >= 0; --index) {
      const piece: IPiece = pieces[index]!;
      const { seconds, speed, kept, shift } = piece;
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        d = V.addScaled(V.addScaled(d, flow.place, -a), flow.rate, -b);
        [a, b] = carryBack(a, b, flow);
      } else if (far) {
        const { fades, first, ended } = far;
        const square: number = fades * fades;
        const left: Vector = V.addScaled(V.addScaled(d, ended.place, -a), ended.rate, -b);
        [a, b] = [
          a * (1 + square) + b * speed * (1 - square),
          (a * (1 - square)) / speed + b * (1 + square),
        ];
        alpha *= 2 * fades;
        d = V.addScaled(
          V.addScaled(V.scale(left, 2 * fades), first.place, a),
          first.rate,
          b,
        );
      } else b += a * seconds;
      const invA: number = 1 / a;
      alpha *= invA;
      b *= invA;
      d = V.scale(d, invA);
      a = 1;
      if (index > 0) {
        d = V.addScaled(d, shift, -1);
        a = kept;
      }
    }
    return { alpha, dConst: d };
  }

  /** Evaluate only the end place of `goOn(from)` without retaining the pieces. */
  function goOnEnd(from: Vector): Vector {
    let at: Vector = from;
    for (let index: number = 0; index < pieces.length; ++index) {
      const piece: IPiece = pieces[index]!;
      const { seconds, speed, kept, shift } = piece;
      if (index > 0) at = V.addScaled(shift, at, kept);
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        at = readShort(piece, flow, at, conditions[index]!)(seconds).place;
        continue;
      }
      if (!far) {
        const { a, b, d }: ICondition = conditions[index]!;
        const rate: Vector = V.scale(V.addScaled(d, at, -a), 1 / b);
        at = V.addScaled(at, rate, seconds);
        continue;
      }
      const next: IPiece | undefined = pieces[index + 1];
      const behind: ICondition = conditions[index + 1] ?? after;
      const a: number = behind.a * (next?.kept ?? 1);
      const d: Vector = next
        ? V.addScaled(behind.d, next.shift, -behind.a)
        : behind.d;
      const { fades, first, ended } = far;
      const [sum, difference]: readonly [number, number] = [a + behind.b * speed, a - behind.b * speed];
      const out: Vector = V.subtract(at, first.place);
      const grown: Vector = V.scale(
        V.addScaled(
          V.addScaled(V.addScaled(d, ended.place, -a), ended.rate, -behind.b),
          out,
          -fades * difference,
        ),
        1 / (sum - fades * fades * difference),
      );
      const faded: Vector = V.addScaled(out, grown, -fades);
      at = V.addScaled(V.addScaled(ended.place, faded, fades), grown, 1);
    }
    return at;
  }

  /** The condition at the begin of each piece, behind what joins there. */
  function goBack(final: ICondition): readonly ICondition[] {
    const found: ICondition[] = [];
    let { a, b, d }: ICondition = final;
    for (let index: number = pieces.length - 1; index >= 0; --index) {
      const piece: IPiece = pieces[index]!;
      const { seconds, speed, kept, shift } = piece;
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        d = V.addScaled(V.addScaled(d, flow.place, -a), flow.rate, -b);
        [a, b] = carryBack(a, b, flow);
      } else if (far) {
        const { fades, first, ended } = far;
        const square: number = fades * fades;
        const left: Vector = V.addScaled(V.addScaled(d, ended.place, -a), ended.rate, -b);
        [a, b] = [a * (1 + square) + b * speed * (1 - square), (a * (1 - square)) / speed + b * (1 + square)];
        d = V.addScaled(
          V.addScaled(V.scale(left, 2 * fades), first.place, a),
          first.rate,
          b,
        );
      } else b += a * seconds;
      // Only the ratio counts, so no number grows with the length of the way.
      [a, b, d] = [1, b / a, V.scale(d, 1 / a)];
      found.push({ a, b, d });
      d = V.addScaled(d, shift, -a);
      a *= kept;
    }
    return found.reverse();
  }

  function goOn(from: Vector): readonly ((seconds: number) => IMassPoint)[] {
    let at: Vector = from;
    return pieces.map((piece, index) => {
      const { seconds, speed, kept, shift } = piece;
      if (index) at = V.addScaled(shift, at, kept);
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        const read = readShort(piece, flow, at, conditions[index]!);
        at = read(seconds).place;
        return read;
      }
      if (!far) {
        const { a, b, d }: ICondition = conditions[index]!;
        const rate: Vector = V.scale(V.addScaled(d, at, -a), 1 / b);
        const start: Vector = at;
        at = V.addScaled(at, rate, seconds);
        return (u) => ({ place: V.addScaled(start, rate, u), rate });
      }
      const next: IPiece | undefined = pieces[index + 1];
      const behind: ICondition = conditions[index + 1] ?? after;
      const a: number = behind.a * (next?.kept ?? 1);
      const d: Vector = next
        ? V.addScaled(behind.d, next.shift, -behind.a)
        : behind.d;
      const { fades, first, ended } = far;
      const [sum, difference]: readonly [number, number] = [a + behind.b * speed, a - behind.b * speed];
      const out: Vector = V.subtract(at, first.place);
      // What fades has its size at the begin and what grows has it at the end, so both stay small.
      const grown: Vector = V.scale(
        V.addScaled(
          V.addScaled(V.addScaled(d, ended.place, -a), ended.rate, -behind.b),
          out,
          -fades * difference,
        ),
        1 / (sum - fades * fades * difference),
      );
      const faded: Vector = V.addScaled(out, grown, -fades);
      const read = (u: number): IMassPoint => {
        const [down, up]: readonly [number, number] = [AutoMovieGeometryMath.exp(-speed * u), AutoMovieGeometryMath.exp(speed * (u - seconds))];
        const { place, rate }: IMassPoint = readLoad(piece, u);
        return {
          place: V.addScaled(V.addScaled(place, faded, down), grown, up),
          rate: V.addScaled(V.addScaled(rate, faded, -speed * down), grown, speed * up),
        };
      };
      at = read(seconds).place;
      return read;
    });
  }
}

/** A time over which the load goes along one parabola, or a flight. */
interface IPiece {
  /** Its length, above 0. */
  readonly seconds: number;

  /** `w`, per second. In a flight that of the mass behind it, of no effect but at the end. */
  readonly speed: number;

  /** Place, rate and half the acceleration of the load at its begin, or `null` in a flight. */
  readonly load: readonly [place: Vector, rate: Vector, bend: Vector] | null;

  /** What joins at its begin turns a place `c` of the mass to `kept c + shift`. */
  readonly kept: number;
  readonly shift: Vector;
}

/** How one pass lies to the one before it. */
interface ICycle {
  readonly turn: (vector: Vector) => Vector;
  readonly back: (vector: Vector) => Vector;
  readonly shift: Vector;
}

interface ICondition {
  readonly a: number;
  readonly b: number;
  readonly d: Vector;
}

/** The coefficients of the end condition after substituting the short flow. */
function carryBack(a: number, b: number, { rise, span, gain }: ReturnType<typeof shortFlow>): readonly [number, number] {
  return [a + (a * rise + b * gain), b + (b * rise + a * span)];
}

/**
 * The solution of c'' = w²(c − p) on a short interval.
 *
 * With z = w u, write A = cosh(z) − 1, B = sinh(z)/z − 1 and C = 2A/z² − 1.
 * Integrating the polynomial load against the hyperbolic sine gives the particular
 * solution −A p₀ − u B p₁ − u² C p₂, with zero initial position and velocity.
 * This keeps the quadratic term on the scale of the load on this interval. The
 * steady particular solution would subtract terms of size 2 p₂/w² at both ends.
 *
 * @reference Al-Mohy and Higham (2011), Computing the Action of the Matrix
 *   Exponential, section 2, polynomial forcing and phi functions.
 */
function shortFlow({ speed, load }: IPiece, u: number) {
  const [origin, slope, bend] = load!;
  const z: number = speed * u;
  const square: number = z * z;
  // For |z| ≤ 1 the omitted tails start at z^18 / 19! and 2 z^18 / 20!,
  // each below half a binary64 epsilon of its leading term even after summation.
  let odd: number = 0;
  let even: number = 0;
  for (let n: number = 16; n >= 2; n -= 2) {
    odd = (square * (1 + odd)) / (n * (n + 1));
    even = (square * (1 + even)) / ((n + 1) * (n + 2));
  }
  const rise: number = (square * (1 + even)) / 2;
  const span: number = u * (1 + odd);
  const gain: number = speed * z * (1 + odd);
  const force = (a: number, b: number, c: number): Vector => ({
    x: a * origin.x + b * slope.x + c * bend.x,
    y: a * origin.y + b * slope.y + c * bend.y,
    z: a * origin.z + b * slope.z + c * bend.z,
  });
  return {
    rise, span, gain,
    place: force(-rise, -u * odd, -u * u * even),
    rate: force(-gain, -rise, -2 * u * odd),
  };
}

/** Start on the boundary condition and add only the change since then. */
function readShort(
  piece: IPiece,
  end: ReturnType<typeof shortFlow>,
  start: Vector,
  { a, b, d }: ICondition,
): (u: number) => IMassPoint {
  const rate: Vector = V.scale(V.addScaled(d, start, -a), 1 / b);
  return (u) => {
    if (u === 0) return { place: start, rate };
    const flow = u === piece.seconds ? end : shortFlow(piece, u);
    return {
      place: V.add(start, V.addScaled(V.addScaled(flow.place, start, flow.rise), rate, flow.span)),
      rate: V.add(rate, V.addScaled(V.addScaled(flow.rate, start, flow.gain), rate, flow.rise)),
    };
  };
}

/** The movement over a load that is neither left nor come to: the load and its bend by `2 / w^2`. */
function readLoad({ speed, load }: IPiece, u: number): IMassPoint {
  const [place, rate, bend]: readonly [Vector, Vector, Vector] = load!;
  return {
    place: V.addScaled(V.addScaled(place, rate, u), bend, u * u + 2 / (speed * speed)),
    rate: V.addScaled(rate, bend, 2 * u),
  };
}

/**
 * Solve a 3x3 linear system `M x = b` by Gaussian elimination with partial pivoting,
 * returning `null` if singular.
 */
function solve3x3(
  m00: number,
  m01: number,
  m02: number,
  m10: number,
  m11: number,
  m12: number,
  m20: number,
  m21: number,
  m22: number,
  b0: number,
  b1: number,
  b2: number,
): Vector | null {
  const a: Float64Array = Float64Array.of(
    m00, m01, m02, b0,
    m10, m11, m12, b1,
    m20, m21, m22, b2,
  );
  for (let col: number = 0; col < 3; ++col) {
    let pivot: number = col;
    let best: number = Math.abs(a[col * 4 + col]!);
    for (let row: number = col + 1; row < 3; ++row) {
      const val: number = Math.abs(a[row * 4 + col]!);
      if (val > best) {
        best = val;
        pivot = row;
      }
    }
    // Dimensionless 1e-12 pivot floor guards near-singular 3x3 cycle-closure matrix (fallback to iterative path).
    if (!(best > 1e-12)) return null;
    if (pivot !== col) {
      for (let k: number = col; k < 4; ++k) {
        const tmp: number = a[col * 4 + k]!;
        a[col * 4 + k] = a[pivot * 4 + k]!;
        a[pivot * 4 + k] = tmp;
      }
    }
    const diag: number = a[col * 4 + col]!;
    for (let row: number = col + 1; row < 3; ++row) {
      const factor: number = a[row * 4 + col]! / diag;
      for (let k: number = col + 1; k < 4; ++k)
        a[row * 4 + k] = a[row * 4 + k]! - factor * a[col * 4 + k]!;
    }
  }
  const z: number = a[11]! / a[10]!;
  const y: number = (a[7]! - a[6]! * z) / a[5]!;
  const x: number = (a[3]! - a[1]! * y - a[2]! * z) / a[0]!;
  return Math.abs(x) < Infinity && Math.abs(y) < Infinity && Math.abs(z) < Infinity
    ? { x, y, z }
    : null;
}
