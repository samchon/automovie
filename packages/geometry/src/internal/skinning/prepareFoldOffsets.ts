import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IPreparedFoldOffsets } from "./IPreparedFoldOffsets";
import type { ISkinFoldTopology } from "./ISkinFoldTopology";
import { prepareSkinFolds } from "./prepareSkinFolds";
import { resolveFoldGroups } from "./resolveFoldGroups";

/**
 * Prepare what a pose adds to the rest vertices of a skin with folds: their
 * fairing.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The links at rest, where every displacement is zero.
 * @param topology Optional precomputed immutable rest seam groups and directed
 *   neighbors for `mesh`, reusable across ordinary and wider fold setups.
 * @returns The groups and evaluator. Its buffer is zero away from the folds and valid
 *   until the next pose.
 */
export function prepareFoldOffsets(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  topology?: ISkinFoldTopology,
): IPreparedFoldOffsets {
  const groups: Int32Array = resolveFoldGroups(mesh);
  const correctives = mesh.skin!.correctives!;
  const fair: ReturnType<typeof prepareSkinFolds> =
    prepareSkinFolds(mesh, correctives, rest, groups, topology);
  const offsets: Float64Array = new Float64Array(mesh.positions.length);
  return { groups, offsets: evaluate };

  function evaluate(posed: readonly IAutoMovieResolvedBone[]): Float64Array {
    for (let i: number = 0; i < correctives.moved.length; ++i) {
      const o: number = 3 * correctives.moved[i]!;
      offsets.fill(0, o, o + 3);
    }
    fair(posed, offsets);
    return offsets;
  }
}
