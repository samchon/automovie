import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";
import type { IAutoMovieMotionHumanPartPrepared } from "./IAutoMovieMotionHumanPartPrepared";

/**
 * Prepare a staged arm trajectory and its supporting body motion on the active clock.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartReachArm<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "reachArm";

  /** Live targets, optional body recourse and stages resolved only after the input guards. */
  readonly props: IAutoMovieMotionHumanPartReachArm.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartReachArm {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanReach.IArm<Instant>, "phases" | "beneath"> {
    /** Earlier slot on this clock, or an earlier command's admitted part. */
    readonly beneath?: string | IAutoMovieMotionHumanPartPrepared;
  }
}
