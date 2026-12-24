import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinEvaluation } from "./prepareSkinEvaluation";

/**
 * Prepare a zero-allocation skinning evaluator writing deformed vertex
 * positions `[x, y, z, ...]` directly into a caller-provided `Float64Array`.
 *
 * Supports linear and dual-quaternion skinning, VRM-style roll-constrained
 * twist helper joints (`skin.rollHelpers`), the skeleton's helpers posed by
 * the pose's `helpers` (`prepareHelperLocals`), and pre-skinning morph
 * targets. A scaled helper scales its skin in bind space before blending
 * (`prepareJointTransforms`): linear skinning applies each influence's scale
 * and rigid transform and blends the results; dual-quaternion skinning blends
 * the scaled points linearly, then applies the blended dual quaternion, Kavan
 * et al. 2008's two-phase skinning. A vertex no scaled joint influences skins
 * exactly as without scale.
 * An optional fifth evaluation argument restricts writes to the listed
 * source vertices at their original offsets. A sixth supplies the pose's
 * corrective offsets where the caller holds them (`prepareSkinEvaluation`).
 *
 * @param mesh The skinned mesh.
 * @param rest The skeleton's rest bones.
 * @param helpers The skeleton's helpers, parents before children.
 */
export function prepareSkinMeshInto(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  out: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  helperPoses?: readonly IAutoMovieHelperPose[],
  subset?: Int32Array,
  offsets?: Float64Array,
) => Float64Array {
  if (mesh.skin === null || mesh.skin.binds)
    throw new Error("skinAutoMovieMesh needs a mesh with a skin over a skeleton");
  const place: ReturnType<typeof prepareSkinEvaluation> =
    prepareSkinEvaluation(mesh, rest, helpers);
  const size: number = mesh.positions.length;
  return (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    helperPoses?: readonly IAutoMovieHelperPose[],
    subset?: Int32Array,
    offsets?: Float64Array,
  ): Float64Array => {
    if (out.length < size)
      throw new RangeError(
        `prepareSkinMeshInto output buffer needs ${size} entries, got ${out.length}`,
      );
    place(posed, helperPoses, undefined, offsets)(
      subset,
      undefined,
      out,
      morphWeights,
    );
    return out;
  };
}
