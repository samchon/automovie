import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinEvaluation } from "./prepareSkinEvaluation";

/**
 * Prepare a zero-allocation skinning evaluator writing deformed vertex
 * positions `[x, y, z, ...]` directly into a caller-provided `Float64Array`.
 *
 * Supports linear and dual-quaternion skinning and pre-skinning morph targets.
 * An optional fourth evaluation argument restricts writes to the listed
 * source vertices at their original offsets. A fifth supplies the pose's
 * corrective offsets where the caller holds them (`prepareSkinEvaluation`).
 *
 * @param mesh The skinned mesh.
 * @param rest The links at rest, parents before children.
 */
export function prepareSkinMeshInto(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  out: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  subset?: Int32Array,
  offsets?: Float64Array,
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
  ): Float64Array => {
    if (out.length < size)
      throw new RangeError(
        `prepareSkinMeshInto output buffer needs ${size} entries, got ${out.length}`,
      );
    place(posed, undefined, offsets)(
      subset,
      undefined,
      out,
      morphWeights,
    );
    return out;
  };
}
