import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

/**
 * The polyline length through the path's centres, mm: the last centre's station by this module's definition.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Sums the straight segment lengths, the definition the limb law used for its last run end.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the centres.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A path with fewer than two centres or a nonpositive length is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the centre count.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure sum coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one number and retains nothing.
 */
export function humanPathRunsLength(centres: readonly AutoMovieHumanPathRuns.V3[]): number {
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
