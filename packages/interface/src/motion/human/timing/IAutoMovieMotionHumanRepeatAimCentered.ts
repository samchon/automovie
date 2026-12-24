import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanRepeatAim } from "./IAutoMovieMotionHumanRepeatAim";

/**
 * An axis pointing at a central target before and after each lateral sweep.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatAimCentered extends Pick<
  IAutoMovieMotionHumanRepeatAim,
  "type" | "effector" | "axis"
> {
  /** Moves from the target to one side, across to the other and back. */
  mode: "centered";
  /** The target at the centre of the sweep. */
  target: IAutoMovieMotionFrameTarget;
  /**
   * Full yaw about world up through the wrist, in (0, 180) degrees.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   */
  span: number;
  /**
   * Allow skill and seed to shorten the sweep and redistribute cycle times
   * within the window. Defaults to false, for equal full-span cycles.
   */
  vary?: boolean;
}
