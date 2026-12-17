import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";

/**
 * The polyline length through the path's centres, mm: the last centre's station by this module's definition.
 */
export function humanPathRunsLength(
  centres: readonly AutoMovieHumanPathRuns.V3[],
): number {
  if (centres.length < 2) throw new Error("a path needs at least two centres");
  let total: number = 0;
  for (let k: number = 1; k < centres.length; ++k)
    total += Math.hypot(
      centres[k]![0]! - centres[k - 1]![0]!,
      centres[k]![1]! - centres[k - 1]![1]!,
      centres[k]![2]! - centres[k - 1]![2]!,
    );
  if (total <= 0) throw new Error("path length is not positive");
  return total;
}
