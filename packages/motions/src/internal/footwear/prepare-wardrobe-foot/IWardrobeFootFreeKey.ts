import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieResolvedBones } from "@automovie/interface";
import type { IWardrobeFootKeyPose } from "../IWardrobeFootKeyPose";

export interface IWardrobeFootFreeKey extends IWardrobeFootKeyPose {
  aimed: IAutoMovieMotionHumanPosture;
  bend: IAutoMovieVector3;
  bones: IAutoMovieResolvedBones;
  room: number;
}
