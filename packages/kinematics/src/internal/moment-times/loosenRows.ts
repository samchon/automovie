import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { IGivenBound } from "./IGivenBound";
import type { IMomentRow } from "./IMomentRow";

/**
 * Rows without the bounds that a plan leaves out.
 *
 * A declared bound that gives way becomes a wish in layer `-1`, met before author preferences so
 * times miss it by no more than what excludes it asks for. A rig limit or a round-found bound
 * that gives way enters dedicated layer `2` (after author preferences in layer `1` and before
 * unyielded shortest-duration wishes in layer `3`), so it takes all remaining free slack without
 * crushing stated beats or competing against unyielded limits.
 */
export function loosenRows(
  rows: readonly IMomentRow[],
  given: readonly IGivenBound[],
  durations: readonly IAutoMovieResolvedDuration[],
  declared: number,
  tolerance: number,
): readonly IMomentRow[] {
  const sides: Map<number, IGivenBound["side"][]> = new Map();
  for (const { duration, side } of given)
    sides.set(duration, [...(sides.get(duration) ?? []), side]);
  return rows.flatMap((row: IMomentRow): readonly IMomentRow[] => {
    const left: readonly IGivenBound["side"][] | undefined = sides.get(
      row.duration,
    );
    if (left === undefined) return [row];
    const isLeft = (side: "least" | "most"): boolean => left.includes(side) || left.includes(null);
    const wish: number = isLeft("least") && row.least > -Infinity
      ? row.least
      : row.most;
    const least: number = isLeft("least") ? -Infinity : row.least;
    const most: number = isLeft("most") ? Infinity : row.most;
    const target: number = Math.min(most, Math.max(least, row.wish));
    const bound: IAutoMovieResolvedDuration | undefined =
      durations[row.duration];
    const isLimitOrFound: boolean =
      row.duration >= declared || (bound !== undefined && bound.limit !== null);
    const relaxed: IMomentRow = {
      ...row,
      least,
      most,
      layer: isLimitOrFound && row.layer === 3 && isLeft("least") ? 0 : row.layer,
      target,
      weight: Math.max(Math.abs(target), tolerance),
    };
    return [
      relaxed,
      {
        ...row,
        least: -Infinity,
        most: Infinity,
        layer: isLimitOrFound ? 2 : -1,
        wish,
        target: wish,
        weight: Math.max(Math.abs(wish), tolerance),
      },
    ];
  });
}
