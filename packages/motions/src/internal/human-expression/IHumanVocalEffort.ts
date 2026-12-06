import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

/** A staged vocal effort's fixed timing and peak pose. */
export interface IHumanVocalEffort {
  rise: number;
  hold: number;
  angles: IAutoMovieMotionHumanPose.Angles;
}
