import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareFoldOffsets } from "./prepareFoldOffsets";
import { prepareSkinBlend } from "./prepareSkinBlend";

/**
 * Resolve one pose, then evaluate the requested points and differentials
 * with the same affine blend. The reader is valid until the next pose.
 * Positions use source offsets. Matrices follow the selected vertex order
 * and can cover a prefix when contact extends a strain patch. One pose
 * has one driven rest surface. Extra samples at its normal boundary
 * request positions only where the first pass has not produced them.
 * A full CPU reader can supply a slot per source vertex to scatter the
 * same derivatives directly into the strain solve. A negative slot omits it.
 *
 * A skin with `correctives` moves its rest points by the pose before the
 * blend. A caller that already holds this pose's offsets supplies them, laid
 * out as the mesh's positions, and they are not calculated again.
 */
export function prepareSkinEvaluation(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): ReturnType<typeof prepareSkinBlend> {
  return prepareSkinBlend(mesh, rest, () => prepareFoldOffsets(mesh, rest).evaluate);
}
