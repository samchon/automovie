import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";
import { getUpHalfKneelingPose } from "../../floor-support/recovery/getUpHalfKneelingPose";

/**
 * Lead with the left foot while the right knee carries the body onto the ledge.
 */
export const HUMAN_SUPPORT_SCRAMBLE_DATA_HALF_KNEEL: IAutoMovieMotionHumanSupport.IStance["prefer"] =
  getUpHalfKneelingPose("left");
