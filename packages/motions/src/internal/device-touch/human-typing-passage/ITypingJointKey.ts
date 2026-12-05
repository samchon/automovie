import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The fitted joints at one typing second. */
export interface ITypingJointKey {
  time: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
