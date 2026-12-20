import type { IAutoMovieMotionFlightPlane } from "./IAutoMovieMotionFlightPlane";

/** Moving plane on the flight clock. */
export interface IAutoMovieMotionFlightPlaneBinding {
  /** The input category. */
  readonly type: "flightPlane";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightPlane;
}
