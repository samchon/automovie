import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { readPart } from "./readPart";

/** Most knots of one stretch. */
const MOST_KNOTS = 4096;

/**
 * Join exact values by a spline whose second derivative does not jump.
 *
 * An interval is halved while its middle is off by more than the tolerance.
 *
 * @param read The exact value at a parameter.
 * @param knots Parameters in rising order at which it is met.
 * @param slopes Its rate at the first and at the last one, or `null` where the spline
 *   chooses it.
 * @param bend Its second derivative at the first one, or `null` when it is not asked.
 * @returns The spline, or `null` when it would need too many knots.
 */
export function fitPlaces(
  read: (at: number) => readonly number[],
  knots: readonly number[],
  slopes: readonly [begin: readonly number[] | null, end: readonly number[] | null],
  bend: readonly number[] | null,
  tolerance: number,
): IWayPart | null {
  const width: number = read(knots[0]!).length;
  let spots: readonly (readonly [at: number, value: readonly number[]])[] = knots.map((at) => [at, read(at)]);
  for (;;) {
    const part: IWayPart = fitSpline(spots.map(([at, value], index) => ({
      at, value, bend: index === 0 ? bend : null, hard: false,
      slope: index === 0 ? slopes[0] : index === spots.length - 1 ? slopes[1] : null,
    })));
    const added = spots.slice(1).map(([at], index): readonly [number, readonly number[]] => {
      const middle: number = (at + spots[index]![0]) / 2;
      return [middle, read(middle)];
    }).filter(([at, value]) => Math.sqrt(readPart(part, width, at).reduce((sum, one, c) => sum + (one - value[c]!) ** 2, 0)) > tolerance);
    if (added.length === 0) return part;
    if (spots.length + added.length > MOST_KNOTS) return null;
    spots = [...spots, ...added].sort(([a], [b]) => a - b);
  }
}
