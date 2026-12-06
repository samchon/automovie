import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A key of a look: its second and the posture fitted there.
 */
export interface IHumanGazeFittedTrack {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}
