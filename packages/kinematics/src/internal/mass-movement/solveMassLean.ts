import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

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
 * @param begin Where the mass is at the begin.
 * @param end What `c + c' / w` has to be at the end.
 * @param work Charged the pieces before both passes.
 * @returns For each piece where the mass is at some seconds since its begin.
 */
export function solveMassLean(
  pieces: readonly IPiece[],
  begin: IAutoMovieVector3,
  end: IAutoMovieVector3,
  work?: IAutoMovieWorkObserver,
): readonly ((seconds: number) => IMassPoint)[] {
  work?.debit("operations", pieces.length);
  const last: IPiece = pieces[pieces.length - 1]!;
  // One transfer serves both boundary passes and the endpoints of the written curve.
  // Beyond wT = 1 use the bounded exponential form even when reading near the start.
  const short = pieces.map((piece) =>
    piece.load && piece.speed * piece.seconds <= 1
      ? shortFlow(piece, piece.seconds)
      : null,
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
  const after: ICondition = { a: 1, b: 1 / last.speed, d: end };
  const conditions: readonly ICondition[] = goBack();
  return goOn();

  /** The condition at the begin of each piece, behind what joins there. */
  function goBack(): readonly ICondition[] {
    const found: ICondition[] = [];
    let { a, b, d }: ICondition = after;
    for (let index: number = pieces.length - 1; index >= 0; --index) {
      const piece: IPiece = pieces[index]!;
      const { seconds, speed, kept, shift } = piece;
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        d = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(d, flow.place, -a), flow.rate, -b);
        [a, b] = carryBack(a, b, flow);
      } else if (far) {
        const { fades, first, ended } = far;
        const square: number = fades * fades;
        const left: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.addScaled(d, ended.place, -a),
          ended.rate,
          -b,
        );
        [a, b] = [a * (1 + square) + b * speed * (1 - square), (a * (1 - square)) / speed + b * (1 + square)];
        d = AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(left, 2 * fades), first.place, a),
          first.rate,
          b,
        );
      } else b += a * seconds;
      // Only the ratio counts, so no number grows with the length of the way.
      [a, b, d] = [1, b / a, AutoMovieGeometryVector3.scale(d, 1 / a)];
      found.push({ a, b, d });
      d = AutoMovieGeometryVector3.addScaled(d, shift, -a);
      a *= kept;
    }
    return found.reverse();
  }

  function goOn(): readonly ((seconds: number) => IMassPoint)[] {
    let at: IAutoMovieVector3 = begin;
    return pieces.map((piece, index) => {
      const { seconds, speed, kept, shift } = piece;
      if (index) at = AutoMovieGeometryVector3.addScaled(shift, at, kept);
      const [flow, far] = [short[index], long[index]];
      if (flow) {
        const read = readShort(piece, flow, at, conditions[index]!);
        at = read(seconds).place;
        return read;
      }
      if (!far) {
        const { a, b, d }: ICondition = conditions[index]!;
        const rate: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.addScaled(d, at, -a), 1 / b);
        const start: IAutoMovieVector3 = at;
        at = AutoMovieGeometryVector3.addScaled(at, rate, seconds);
        return (u) => ({ place: AutoMovieGeometryVector3.addScaled(start, rate, u), rate });
      }
      const next: IPiece | undefined = pieces[index + 1];
      const behind: ICondition = conditions[index + 1] ?? after;
      const a: number = behind.a * (next?.kept ?? 1);
      const d: IAutoMovieVector3 = next
        ? AutoMovieGeometryVector3.addScaled(behind.d, next.shift, -behind.a)
        : behind.d;
      const { fades, first, ended } = far;
      const [sum, difference]: readonly [number, number] = [a + behind.b * speed, a - behind.b * speed];
      const out: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(at, first.place);
      // What fades has its size at the begin and what grows has it at the end, so both stay small.
      const grown: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(d, ended.place, -a), ended.rate, -behind.b),
          out,
          -fades * difference,
        ),
        1 / (sum - fades * fades * difference),
      );
      const faded: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(out, grown, -fades);
      const read = (u: number): IMassPoint => {
        const [down, up]: readonly [number, number] = [AutoMovieGeometryMath.exp(-speed * u), AutoMovieGeometryMath.exp(speed * (u - seconds))];
        const { place, rate }: IMassPoint = readLoad(piece, u);
        return {
          place: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(place, faded, down), grown, up),
          rate: AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(rate, faded, -speed * down), grown, speed * up),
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
  readonly load: readonly [place: IAutoMovieVector3, rate: IAutoMovieVector3, bend: IAutoMovieVector3] | null;

  /** What joins at its begin turns a place `c` of the mass to `kept c + shift`. */
  readonly kept: number;
  readonly shift: IAutoMovieVector3;
}

interface ICondition {
  readonly a: number;
  readonly b: number;
  readonly d: IAutoMovieVector3;
}

/** The coefficients of the end condition after substituting the short flow. */
function carryBack(
  a: number,
  b: number,
  { rise, span, gain }: ReturnType<typeof shortFlow>,
): readonly [number, number] {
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
  const force = (a: number, b: number, c: number): IAutoMovieVector3 => ({
    x: a * origin.x + b * slope.x + c * bend.x,
    y: a * origin.y + b * slope.y + c * bend.y,
    z: a * origin.z + b * slope.z + c * bend.z,
  });
  return {
    rise,
    span,
    gain,
    place: force(-rise, -u * odd, -u * u * even),
    rate: force(-gain, -rise, -2 * u * odd),
  };
}

/** Start on the boundary condition and add only the change since then. */
function readShort(
  piece: IPiece,
  end: ReturnType<typeof shortFlow>,
  start: IAutoMovieVector3,
  { a, b, d }: ICondition,
): (u: number) => IMassPoint {
  const rate: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.addScaled(d, start, -a), 1 / b);
  return (u) => {
    if (u === 0) return { place: start, rate };
    const flow = u === piece.seconds ? end : shortFlow(piece, u);
    return {
      place: addShortChange(start, flow.place, start, flow.rise, rate, flow.span),
      rate: addShortChange(rate, flow.rate, start, flow.gain, rate, flow.rise),
    };
  };
}

/** Keep both scaled additions in vector order before adding the initial value. */
function addShortChange(
  base: IAutoMovieVector3,
  forcing: IAutoMovieVector3,
  start: IAutoMovieVector3,
  startScale: number,
  rate: IAutoMovieVector3,
  rateScale: number,
): IAutoMovieVector3 {
  const sx = start.x * startScale;
  const sy = start.y * startScale;
  const sz = start.z * startScale;
  const x = forcing.x + sx;
  const y = forcing.y + sy;
  const z = forcing.z + sz;
  const rx = rate.x * rateScale;
  const ry = rate.y * rateScale;
  const rz = rate.z * rateScale;
  const dx = x + rx;
  const dy = y + ry;
  const dz = z + rz;
  return { x: base.x + dx, y: base.y + dy, z: base.z + dz };
}

/** The movement over a load that is neither left nor come to: the load and its bend by `2 / w^2`. */
function readLoad({ speed, load }: IPiece, u: number): IMassPoint {
  const [place, rate, bend]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = load!;
  return {
    place: AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(place, rate, u),
      bend,
      u * u + 2 / (speed * speed),
    ),
    rate: AutoMovieGeometryVector3.addScaled(rate, bend, 2 * u),
  };
}
