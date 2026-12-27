import type { IWayPart } from "./IWayPart";
import { fitSpline } from "./fitSpline";
import { readPart } from "./readPart";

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
 * @returns The spline, and what it misses at the middles of its intervals when the tolerance
 *   needs too many knots, 0 on success, or null if no closer parameter can be used.
 */
export function fitPlaces(
  read: (at: number) => readonly number[],
  knots: readonly number[],
  slopes: readonly [begin: readonly number[] | null, end: readonly number[] | null],
  bend: readonly number[] | null,
  tolerance: number,
): { readonly part: IWayPart; readonly missed: number | null } {
  let spots: readonly (readonly [at: number, value: readonly number[]])[] = knots.map(
    (at) => [at, read(at)],
  );
  const width: number = spots[0]![1].length;
  // An interval that is near enough stays while others are halved, and its middle with it.
  const known: Map<number, readonly number[]> = new Map();
  for (;;) {
    const part: IWayPart = fitSpline(
      spots.map(([at, value], index) => ({
        at,
        value,
        bend: index === 0 ? bend : null,
        hard: false,
        slope: index === 0
          ? slopes[0]
          : index === spots.length - 1
            ? slopes[1]
            : null,
      })),
    );
    const middles = spots.slice(1).map(
      (
        [at],
        index,
      ): readonly [at: number, value: readonly number[], miss: number] => {
        const middle: number = (at + spots[index]![0]) / 2;
        const value: readonly number[] = known.get(middle) ?? read(middle);
        known.set(middle, value);
        return [
          middle,
          value,
          Math.sqrt(
            readPart(part, width, middle).reduce(
              (sum, one, c) => {
                const delta = one - value[c]!;
                return sum + delta * delta;
              },
              0,
            ),
          ),
        ];
      },
    );
    const added: (readonly [number, readonly number[]])[] = [];
    let missed = 0;
    for (const [index, [at, value, miss]] of middles.entries()) {
      if (miss <= tolerance) continue;
      if (
        at > spots[index]![0] &&
        at < spots[index +
        1]![0] &&
        miss > tolerance
      ) {
        added.push([at, value]);
        missed = Math.max(missed, miss);
      } else return { part, missed: null };
    }
    if (added.length === 0) return { part, missed: 0 };
    if (spots.length + added.length > MOST_KNOTS) return { part, missed };
    spots = [...spots, ...added].sort(([a], [b]) => a - b);
  }
}

/** Most knots of one stretch. */
const MOST_KNOTS = 4096;
