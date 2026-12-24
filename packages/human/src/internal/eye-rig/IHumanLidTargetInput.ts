import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanChannelMotion } from "../skin-rig/IHumanChannelMotion";
import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanLidRig } from "./IHumanLidRig";

/** The skin, gaze and helper inputs shared by all lid corrective poses. */
export interface IHumanLidTargetInput {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  accuracy: number;
  rig: IHumanLidRig;
  /** The rig of the whole skin, which has the lids. */
  skin: IHumanSkinPoser;
  positions: ArrayLike<number>;
  palette: readonly string[];
  boneIndices: readonly number[];
  weights: readonly number[];
  carried: readonly IAutoMovieMeshMorphTarget[];
  /** How the channels of the gaze turn the eyes. */
  gaze: readonly IHumanChannelMotion[];
  shape: ReturnType<typeof AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape>;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}
