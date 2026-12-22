import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinCorrectives } from "./prepareSkinCorrectives";
import { prepareSkinFolds } from "./prepareSkinFolds";

/**
 * Prepare what a pose adds to a corrected skin's rest vertices: the network's
 * displacements and, where the skin declares folds, their fairing.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The skeleton's rest bones, where every displacement is zero.
 * @param helpers The skeleton's helpers.
 * @returns The evaluator. Its buffer is zero away from the vertices the
 *   network moves and valid until the next pose.
 */
export function prepareSkinOffsets(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  helperPoses?: readonly IAutoMovieHelperPose[],
) => Float64Array {
  const correctives: IAutoMovieMeshSkinCorrectives = mesh.skin!.correctives!;
  const correct: ReturnType<typeof prepareSkinCorrectives> =
    prepareSkinCorrectives(correctives, rest, mesh.positions.length / 3);
  const { folds }: typeof correctives = correctives;
  if (folds === undefined) return correct;
  const fair: ReturnType<typeof prepareSkinFolds> =
    prepareSkinFolds(mesh, folds, rest, helpers);
  return (posed, helperPoses): Float64Array => {
    const offsets: Float64Array = correct(posed);
    fair(posed, offsets, helperPoses);
    return offsets;
  };
}
