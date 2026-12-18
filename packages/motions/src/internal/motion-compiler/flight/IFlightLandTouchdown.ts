import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FlightIncomingPoint } from "../../airborne-motion/FlightIncomingPoint";

/** The body as its flight brings it to the ground. */
export interface IFlightLandTouchdown {
  /** The displayed posture. */
  readonly posture: IAutoMovieMotionHumanPosture;

  /** The root's incoming velocity, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** The incoming rate of anything a posture gives, its unit per second. */
  readonly motion: (point: FlightIncomingPoint) => IAutoMovieVector3;
}
