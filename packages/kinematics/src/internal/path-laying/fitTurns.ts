import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { readPart } from "./readPart";
import { turnBetween } from "./turnBetween";

/**
 * Join exact attitudes by a spline of their four numbers.
 *
 * An interval is halved while its middle is off by more than the tolerance. Neighbours keep
 * the side of the four numbers on which they are nearer.
 *
 * @param face The exact attitude at a parameter, on either side.
 * @param knots Parameters in rising order at which it is met.
 * @param slopes Its rate at the first and at the last one on the side of `face`, or `null`
 *   where the spline chooses it.
 * @param before The attitude from which this stretch goes on, or `null`.
 * @returns The spline, and what it misses at the middles of its intervals when the tolerance
 *   needs too many knots, or else 0.
 */
export function fitTurns(
  face: (at: number) => readonly number[],
  knots: readonly number[],
  slopes: readonly [begin: readonly number[] | null, end: readonly number[] | null],
  before: readonly number[] | null,
  tolerance: number,
): { readonly part: IWayPart; readonly missed: number } {
  const allowed: number = Math.max(tolerance, ROUNDING);
  const known: Map<number, readonly number[]> = new Map();
  const read = (at: number): readonly number[] => {
    const turn: readonly number[] = known.get(at) ?? face(at);
    known.set(at, turn);
    return turn;
  };
  let spots: readonly number[] = knots;
  for (;;) {
    let last: readonly number[] | null = before;
    const points = spots.map((at, index) => {
      const turn: readonly number[] = read(at);
      const side: number = last !== null && last.reduce((sum, value, c) => sum + value * turn[c]!, 0) < 0
        ? -1
        : 1;
      const slope: readonly number[] | null = index === 0
        ? slopes[0]
        : index === spots.length - 1
          ? slopes[1]
          : null;
      last = turn.map((value) => side * value);
      return {
        at,
        value: last,
        slope: slope && slope.map((value) => side * value),
        bend: null,
        hard: false,
      };
    });
    const part: IWayPart = fitSpline(points);
    const middles: readonly number[] = spots.slice(1).map(
      (at, index) => (at + spots[index]!) / 2,
    );
    const misses: readonly number[] = middles.map((at) =>
      turnBetween(read(at), readPart(part, 4, at)),
    );
    const added: readonly number[] = middles.filter(
      (_, index) => misses[index]! > allowed,
    );
    if (added.length === 0) return { part, missed: 0 };
    if (spots.length + added.length > MOST_KNOTS)
      return { part, missed: misses.reduce((
      most,
      one,
    ) => Math.max(most, one), 0) };
    spots = [...spots, ...added].sort((a, b) => a - b);
  }
}

/** Most knots of an attitude on one stretch. */
const MOST_KNOTS = 4096;

/** Rounding of a turn that is read from the direction of a way, degrees. */
const ROUNDING = 1e-4;
