import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinEvaluation } from "./prepareSkinEvaluation";

/**
 * Prepare a zero-allocation skinning evaluator writing deformed vertex
 * positions `[x, y, z, ...]` directly into a caller-provided `Float64Array`.
 *
 * Supports linear and dual-quaternion skinning and pre-skinning morph targets.
 * An optional fourth evaluation argument restricts writes to the listed
 * source vertices at their original offsets. A fifth supplies the pose's
 * corrective offsets where the caller holds them (`prepareSkinEvaluation`).
 * The caller may also request the derivative of each posed point with
 * respect to its rest point for a prefix of this vertex order. Each
 * row-major 3 by 3 matrix occupies nine entries in the supplied buffer.
 *
 * @param mesh The skinned mesh.
 * @param rest The links at rest, parents before children.
 */
export function prepareSkinMeshInto(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  transforms?: ReturnType<typeof prepareJointTransforms>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  out: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  subset?: Int32Array,
  offsets?: Float64Array,
  matrices?: Float64Array,
) => Float64Array {
  if (mesh.skin === null || mesh.skin.binds)
    throw new Error("skinAutoMovieMesh needs a mesh with a skin over a skeleton");
  const place: ReturnType<typeof prepareSkinEvaluation> =
    prepareSkinEvaluation(mesh, rest);
  const size: number = mesh.positions.length;
  return (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    subset?: Int32Array,
    offsets?: Float64Array,
    matrices?: Float64Array,
  ): Float64Array => {
    if (out.length < size)
      throw new RangeError(
        `prepareSkinMeshInto output buffer needs ${size} entries, got ${out.length}`,
      );
    if (
      matrices !== undefined &&
      (matrices.length % 9 !== 0 ||
        matrices.length / 9 > (subset?.length ??
        size / 3))
    )
      throw new RangeError("Skin derivatives need one 3 by 3 matrix per selected prefix vertex");
    if (subset?.length === 0) return out;
    place(posed, undefined, offsets, transforms)(subset, matrices, out, morphWeights);
    return out;
  };
}
