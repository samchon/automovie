import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinFolds } from "./prepareSkinFolds";

/**
 * Prepare what a pose adds to the rest vertices of a skin with folds: their
 * fairing.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The skeleton's rest bones, where every displacement is zero.
 * @param helpers The skeleton's helpers.
 * @returns The evaluator. Its buffer is zero away from the folds and valid
 *   until the next pose.
 */
export function prepareSkinOffsets(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  helperPoses?: readonly IAutoMovieHelperPose[],
) => Float64Array {
  const correctives = mesh.skin!.correctives!;
  const fair: ReturnType<typeof prepareSkinFolds> =
    prepareSkinFolds(mesh, correctives, rest, helpers);
  const offsets: Float64Array = new Float64Array(mesh.positions.length);
  return (posed, helperPoses): Float64Array => {
    for (let i: number = 0; i < correctives.moved.length; ++i) {
      const o: number = 3 * correctives.moved[i]!;
      offsets.fill(0, o, o + 3);
    }
    fair(posed, offsets, helperPoses);
    return offsets;
  };
}
