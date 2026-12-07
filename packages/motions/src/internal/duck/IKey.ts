import type {
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One key of a duck: its second, the entry posture ducked as that second's
 * edge needs, and the duck.
 */
export interface IKey {
  /** Seconds of the action. */
  time: number;

  /** The ducked posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** The duck. */
  duck: IAutoMovieMotionHumanDuck.IDuck;
}
