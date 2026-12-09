import {
  type IAutoMovieMesh,
  type IAutoMovieMeshMorphTarget,
  type IAutoMoviePose,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieSkinRollHelper,
} from "@automovie/interface";

import { prepareMorphTargetWeights as prepareMorphTargetWeightsOwner } from "../internal/skinning/prepareMorphTargetWeights";
import { prepareSkinMesh as prepareSkinMeshOwner } from "../internal/skinning/prepareSkinMesh";
import { prepareSkinMeshInto as prepareSkinMeshIntoOwner } from "../internal/skinning/prepareSkinMeshInto";
import { resolveSkinRollHelperRotation as resolveSkinRollHelperRotationOwner } from "../internal/skinning/resolveSkinRollHelperRotation";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieEngineSkinning {
  /**
   * Prepare pose-driven morph target weights, one per target.
   *
   * A target without a driver yields `undefined`. Supports both single-axis
   * and multi-factor compound drivers.
   */
  export function prepareMorphTargetWeights(
    targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
  ): (pose: IAutoMoviePose) => (number | undefined)[] {
    return prepareMorphTargetWeightsOwner(targets);
  }

  /**
   * Prepare admitted mesh vertices and rest bones for skinning by posed bones.
   */
  export function prepareSkinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
  ) => number[] {
    return prepareSkinMeshOwner(mesh, rest);
  }

  /**
   * Prepare a zero-allocation skinning evaluator writing posed vertex
   * positions `[x, y, z, ...]` into a caller-owned `Float64Array`.
   */
  export function prepareSkinMeshInto(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
  ) => Float64Array {
    return prepareSkinMeshIntoOwner(mesh, rest);
  }

  /**
   * Evaluate one VRM 1.0 roll-constrained helper joint's local rotation from
   * its source humanoid bone's rest and posed local rotations.
   */
  export function resolveRollHelperRotation(
    sourceRestLocal: IAutoMovieQuaternion,
    sourcePosedLocal: IAutoMovieQuaternion,
    helper: Pick<
      IAutoMovieSkinRollHelper,
      "parent" | "source" | "rest" | "rollAxis" | "weight"
    >,
  ): IAutoMovieQuaternion {
    return resolveSkinRollHelperRotationOwner(
      sourceRestLocal,
      sourcePosedLocal,
      helper,
    );
  }
}
