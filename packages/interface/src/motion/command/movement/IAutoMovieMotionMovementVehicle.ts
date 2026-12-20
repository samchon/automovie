import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionGuide } from "./IAutoMovieMotionGuide";
import type { IAutoMovieMotionTravel } from "./IAutoMovieMotionTravel";

/** A vehicle whose wheels, tracks, forks or hull answer to the way it goes. */
export interface IAutoMovieMotionMovementVehicle {
  /** The vehicle. */
  readonly type: "vehicle";

  /** The compiler reads the rig and vehicle data from one model. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;

  /** What it follows: an authored trajectory or the entity that draws it. */
  readonly guide: IAutoMovieMotionGuide;

  /**
   * Independent joint tracks on the same clock, including stops in the guide.
   *
   * Refuse another driver for a joint already controlled by the vehicle,
   * such as a steering or rolling wheel.
   */
  readonly travels?: readonly IAutoMovieMotionTravel[];
}
