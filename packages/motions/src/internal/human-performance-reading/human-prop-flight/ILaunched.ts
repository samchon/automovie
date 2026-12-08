import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

/**
 * A published launch, placed.
 */
export interface ILaunched {
  /** Its film second. */
  time: number;

  /** Its action, with its performer. */
  source: IAutoMovieMotionHumanPropFlight.IFlight["source"];

  /** The launch. */
  launch: IAutoMovieMotionPropLaunch;
}
