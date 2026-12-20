import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionMovementLegged } from "./IAutoMovieMotionMovementLegged";

/** Fit a gait to a rig with measured landmarks. */
export interface IAutoMovieMotionMovementGait extends IAutoMovieMotionMovementLegged.ITravel {
  readonly type: "legged";
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  readonly body?: never;
  /** Individual tempo as a share of the gait table's spread. */
  readonly tempo?: number;
}
