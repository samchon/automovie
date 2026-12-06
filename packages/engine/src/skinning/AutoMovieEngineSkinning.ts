import {
  type IAutoMovieMesh,
  type IAutoMovieMeshMorphTarget,
  type IAutoMoviePose,
  type IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareMorphTargetWeights as prepareMorphTargetWeightsOwner } from "../internal/skinning/prepareMorphTargetWeights";
import { prepareSkinMesh as prepareSkinMeshOwner } from "../internal/skinning/prepareSkinMesh";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieEngineSkinning {
  /**
   * Prepare pose-driven morph target weights, one per target.
   *
   * A target without a driver yields `undefined`.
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
}
