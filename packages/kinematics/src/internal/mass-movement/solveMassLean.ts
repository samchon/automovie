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
  let after: ICondition = { a: 1, b: 1 / last.speed, d: end };
  let conditions: readonly ICondition[] = goBack(after);
  let place: Vector = begin;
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

  /** The condition at the begin of each piece, behind what joins there. */
  function goBack(final: ICondition): readonly ICondition[] {
    const found: ICondition[] = [];
    let { a, b, d }: ICondition = final;
    for (const piece of [...pieces].reverse()) {
      const { seconds, speed, load, kept, shift } = piece;
      if (load) {
        const fades: number = AutoMovieGeometryMath.exp(-speed * seconds);
        const square: number = fades * fades;
        const [first, ended]: readonly [IMassPoint, IMassPoint] = [readLoad(piece, 0), readLoad(piece, seconds)];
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
      const { seconds, speed, load, kept, shift } = piece;
      if (index) at = V.addScaled(shift, at, kept);
      if (!load) {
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
      const [first, ended]: readonly [IMassPoint, IMassPoint] = [readLoad(piece, 0), readLoad(piece, seconds)];
      const fades: number = AutoMovieGeometryMath.exp(-speed * seconds);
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

/** The movement over a load that is neither left nor come to: the load and its bend by `2 / w^2`. */
function readLoad({ speed, load }: IPiece, u: number): IMassPoint {
  const [place, rate, bend]: readonly [Vector, Vector, Vector] = load!;
  return {
    place: V.addScaled(V.addScaled(place, rate, u), bend, u * u + 2 / (speed * speed)),
    rate: V.addScaled(rate, bend, 2 * u),
  };
}
