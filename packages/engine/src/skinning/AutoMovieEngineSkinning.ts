import {
  type IAutoMovieHelperBone,
  type IAutoMovieHelperPose,
  type IAutoMovieMesh,
  type IAutoMovieMeshMorphTarget,
  type IAutoMoviePose,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieSkinRollHelper,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { prepareHelperLocals as prepareHelperLocalsOwner } from "../internal/helper-joints/prepareHelperLocals";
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
   * and multi-factor compound drivers, each reading a humanoid bone's angle
   * from the pose's joints or a skeleton helper's from its helpers.
   */
  export function prepareMorphTargetWeights(
    targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
  ): (pose: IAutoMoviePose) => (number | undefined)[] {
    return prepareMorphTargetWeightsOwner(targets);
  }

  /**
   * Prepare admitted mesh vertices and rest bones for skinning by posed bones,
   * and by the pose's helpers when the skeleton's `helpers` are given.
   */
  export function prepareSkinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    helpers?: readonly IAutoMovieHelperBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
    helperPoses?: readonly IAutoMovieHelperPose[],
  ) => number[] {
    return prepareSkinMeshOwner(mesh, rest, helpers);
  }

  /**
   * Prepare a zero-allocation skinning evaluator writing posed vertex
   * positions `[x, y, z, ...]` into a caller-owned `Float64Array`, posing the
   * skeleton's `helpers`, when given, by the pose's helper articulation.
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
  ) => Float64Array {
    return prepareSkinMeshIntoOwner(mesh, rest, helpers);
  }

  /**
   * Prepare the posed local frames of a skeleton's helpers: each helper's rest
   * rotation times its clinical angles on its axes, and its rest translation
   * plus its slide, relative to its parent. A helper the pose does not list
   * rests.
   *
   * @param helpers The skeleton's helpers, parents before children.
   * @returns The reader of a pose, one local frame per helper in `helpers`
   *   order, in records reused across calls.
   */
  export function prepareHelperLocals(
    helpers: readonly IAutoMovieHelperBone[],
  ): (
    pose: Pick<IAutoMoviePose, "helpers">,
  ) => readonly Pick<IAutoMovieTransform, "translation" | "rotation">[] {
    return prepareHelperLocalsOwner(helpers);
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
