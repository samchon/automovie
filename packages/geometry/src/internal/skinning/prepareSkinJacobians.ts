import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinBlend } from "./prepareSkinBlend";

/**
 * Prepare the reader of skinning's linear part at chosen vertices: the 3 x 3
 * matrix that carries a rest-space displacement of a vertex, such as a morph
 * target's, to its posed displacement, as `prepareSkinMeshInto` skins it.
 *
 * Skinning is affine in the rest position for fixed weights, so the matrix is
 * exact: linear skinning's is the weighted mean of the influences' rotations,
 * and dual-quaternion skinning's is the blended rotation.
 *
 * @returns The reader writing nine row-major entries per listed vertex into
 *   `out`.
 */
export function prepareSkinJacobians(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  vertices: ArrayLike<number>,
  out: Float64Array,
) => Float64Array {
  if (mesh.skin === null || mesh.skin.binds)
    throw new Error("Skin Jacobians need a mesh with a skin over a skeleton.");
  const place = prepareSkinBlend(mesh, rest, undefined,
    prepareJointTransforms(mesh.skin.joints, rest, true));
  return (
    posed: readonly IAutoMovieResolvedBone[],
    vertices: ArrayLike<number>,
    out: Float64Array,
  ): Float64Array => {
    if (out.length < 9 * vertices.length)
      throw new RangeError("Skin Jacobians need nine entries per vertex.");
    if (vertices.length) place(posed)(vertices, out);
    return out;
  };
}
