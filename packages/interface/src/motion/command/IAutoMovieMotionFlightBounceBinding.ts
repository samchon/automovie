import type { IAutoMovieMotionFlightBounce } from "./IAutoMovieMotionFlightBounce";

/** Impact properties of a moving sphere. */
export interface IAutoMovieMotionFlightBounceBinding {
  /** The input category. */
  readonly type: "flightBounce";

  /** Name in the binding environment. */
  readonly name: string;

  readonly value: IAutoMovieMotionFlightBounce;
}
