import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import type { IHumanGroupPose as IGroupPose } from "./IHumanGroupPose";
import type { HumanGroupPreparedTranslation } from "./HumanGroupPreparedTranslation";
import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";

export interface IHumanGroupPlaced {
  segment: IAutoMovieMotionHumanSegment;
  pose: IGroupPose;
  translation: HumanGroupPreparedTranslation;
  articulation: IHumanGroupArticulation | undefined;
  read: (time: number) => IGroupPose;
}
