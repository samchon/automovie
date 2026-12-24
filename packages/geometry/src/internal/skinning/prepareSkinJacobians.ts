import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinEvaluation } from "./prepareSkinEvaluation";

/**
 * Prepare the reader of skinning's linear part at chosen vertices: the 3 x 3
 * matrix that carries a rest-space displacement of a vertex, such as a morph
 * target's, to its posed displacement, as `prepareSkinMeshInto` skins it.
 *
 * Skinning is affine in the rest position for fixed weights, so the matrix is
 * exact: linear skinning's is the weighted mean of each influence's rotation
 * times its bind-space scale, and dual-quaternion skinning's is the blended
 * rotation times the weighted mean of the influences' scales.
 *
 * @returns The reader writing nine row-major entries per listed vertex into
 *   `out`.
 */
export function prepareSkinJacobians(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  vertices: ArrayLike<number>,
  out: Float64Array,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => Float64Array {
  if (mesh.skin === null || mesh.skin.binds)
    throw new Error("Skin Jacobians need a mesh with a skin over a skeleton.");
  const place: ReturnType<typeof prepareSkinEvaluation> =
    prepareSkinEvaluation(mesh, rest, helpers);
  return (
    posed: readonly IAutoMovieResolvedBone[],
    vertices: ArrayLike<number>,
    out: Float64Array,
    helperPoses?: readonly IAutoMovieHelperPose[],
  ): Float64Array => {
    if (out.length < 9 * vertices.length)
      throw new RangeError("Skin Jacobians need nine entries per vertex.");
    place(posed, helperPoses)(vertices, out);
    return out;
  };
}
