import type { AutoMovieHumanJointName } from "../../human";
import type { IAutoMovieMotionHumanLimits } from "../human/law/IAutoMovieMotionHumanLimits";

/**
 * Narrow the joint ranges every operation fits within over an interval.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartJointLimits<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "jointLimits";

  /**
   * Narrow selected axes in unwrapped clinical degrees.
   *
   * Equal endpoints lock an axis. Omitted axes retain their rig constraints, including
   * pose-dependent limits. Never insert zero into the admitted range.
   */
  readonly props: IAutoMovieMotionHumanPartJointLimits.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartJointLimits {
  export interface IProps<
    Instant extends string,
  > extends Pick<IAutoMovieMotionHumanLimits.INarrow<Instant>, "start" | "end"> {
    readonly joints: Readonly<Partial<Record<AutoMovieHumanJointName, Partial<IAutoMovieMotionHumanLimits.IJoint>>>>;
  }
}
