import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The stance pose at an action-local second. */
export interface IHumanGuardStanceKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}
