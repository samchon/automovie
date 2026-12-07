import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWardrobeFootKeyPose } from "../IWardrobeFootKeyPose";

export interface IWardrobeFootFreeKey extends IWardrobeFootKeyPose {
  aimed: IAutoMovieMotionHumanPosture;
  bend: IAutoMovieVector3;
  bones: IAutoMovieResolvedBones;
  room: number;
}
