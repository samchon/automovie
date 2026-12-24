import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";

/**
 * Fit a gait to a rig with measured landmarks.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementGait extends IAutoMovieMotionMovementLegged.ITravel {
  readonly type: "legged";
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  readonly body?: never;
  /** Individual tempo as a share of the gait table's spread. */
  readonly tempo?: number;
}
