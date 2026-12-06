import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A seated posture and its limb goals at one thigh sample.
 */
export interface IThighSample {
  posture: IAutoMovieMotionHumanPosture;
  goals: IAutoMovieMotionHumanPosture["limbs"];
}
