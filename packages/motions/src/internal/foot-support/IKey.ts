import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * One key of the settle.
 */
export interface IKey {
  type: "stop" | "pass";

  /**
   * Action seconds.
   */
  time: number;

  /**
   * The stance's posture there.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * That posture's pose.
   */
  pose: IAutoMoviePose;
}
