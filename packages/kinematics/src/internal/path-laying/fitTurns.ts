import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { readPart } from "./readPart";
import { turnBetween } from "./turnBetween";

/**
 * Join exact attitudes by a spline of their four numbers.
 *
 * Halve each interval that misses at its middle or either quarter point. Keep neighbouring
 * quaternions on the nearer side.
 *
 * @param face The exact attitude at a parameter, on either side.
 * @param knots Parameters in rising order at which it is met.
 * @param slopes Its rate at the first and at the last one on the side of `face`, or `null`
 *   where the spline chooses it.
 * @param before The attitude from which this stretch goes on, or `null`.
 * @returns The spline, and what it misses at the sampled points when the tolerance
 *   needs too many knots, or else 0.
 *
 * @reference [K. Shoemake, Animating Rotation with Quaternion Curves, SIGGRAPH 1985, pp. 245–254](https://doi.org/10.1145/325334.325242): antipode-aligned quaternion spline interpolation on `S³`.
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.5]: adaptive midpoint-bisected cubic spline refinement to a target error tolerance.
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
    // A symmetric turn can agree at its midpoint while both flanks miss.
    // Split once per offending piece and reuse its samples on the next fit.
    const added: number[] = [];
    let missed = 0;
    for (let i = 1; i < spots.length; ++i) {
      const from = spots[i - 1]!;
      const to = spots[i]!;
      const middle = from + (to - from) / 2;
      let worst = 0;
      for (const fraction of [0.25, 0.5, 0.75]) {
        const at = from + (to - from) * fraction;
        if (from < at && at < to)
          worst = Math.max(worst, turnBetween(read(at), readPart(part, 4, at)));
      }
      if (worst <= allowed) continue;
      missed = Math.max(missed, worst);
      if (from < middle && middle < to) added.push(middle);
    }
    if (!added.length || spots.length + added.length > MOST_KNOTS)
      return { part, missed };
    spots = [...spots, ...added].sort((a, b) => a - b);
  }
}

/**
 * Most knots of an attitude on one stretch (`2¹²` cap on adaptive midpoint bisection,
 * count) so pathological curvature terminates and reports a missed-attitude finding.
 */
const MOST_KNOTS = 4096;

/** Rounding floor of a turn read from the direction of a way, degrees (1e-4 deg, numerical tangent noise floor). */
const ROUNDING = 1e-4;
