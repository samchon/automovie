import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieExpressionJoint,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanLidRig } from "./IHumanLidRig";

/** The skin, gaze and helper inputs shared by all lid corrective poses. */
export interface IHumanLidTargetInput {
  rig: IHumanLidRig;
  positions: ArrayLike<number>;
  palette: readonly string[];
  boneIndices: readonly number[];
  weights: readonly number[];
  head: IAutoMovieResolvedBone;
  eyes: readonly IAutoMovieResolvedBone[];
  resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[];
  follow: (pose: IAutoMoviePose) => IAutoMoviePose;
  skeleton: IAutoMovieSkeleton;
  carried: readonly IAutoMovieMeshMorphTarget[];
  /** How the channels of the gaze turn the eyes. */
  gaze: readonly IAutoMovieExpressionJoint[];
  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}
