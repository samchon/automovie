import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ISkinFoldTopology } from "./ISkinFoldTopology";
import { prepareFoldOffsets } from "./prepareFoldOffsets";

/**
 * Prepare what a pose adds to the rest vertices of a skin with folds: their
 * fairing. `prepareFoldOffsets` also tells how far a pose stays short of it.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The links at rest, where every displacement is zero.
 * @param topology Optional precomputed immutable rest seam groups and directed
 *   neighbors for `mesh`, reusable across ordinary and wider fold setups.
 * @returns The evaluator. Its buffer is zero away from the folds and valid
 *   until the next pose.
 */
export function prepareSkinOffsets(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  topology?: ISkinFoldTopology,
): (posed: readonly IAutoMovieResolvedBone[]) => Float64Array {
  return prepareFoldOffsets(mesh, rest, topology).offsets;
}
