import type { IAutoMovieMotionHumanRidePostingCue } from "../human/templates/carrier/IAutoMovieMotionHumanRidePostingCue";
import type { IAutoMovieMotionHumanRidePostingPeriod } from "../human/templates/carrier/IAutoMovieMotionHumanRidePostingPeriod";
import type { IAutoMovieMotionHumanSeatOffset } from "./IAutoMovieMotionHumanSeatOffset";

/**
 * Move a carried body on its seat in step with its carrier's own cycle: the rise
 * of a posting trot, the rock of a canter.
 *
 * The body is back at rest on the seat as each cycle opens, and keeps its feet
 * on their rests and its hands on their grips. The movement fades in and out at
 * the ends of the action, and rests outside the cycles of a cue track.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSeatCycle {
  /** Operation requested by a reached input. */
  readonly type: "seatCycle";

  /** The cycle and the movement on it. */
  readonly props: {
    /** A fixed period, or the cue track whose instants open the cycles. */
    readonly cycle:
      | IAutoMovieMotionHumanRidePostingPeriod
      | IAutoMovieMotionHumanRidePostingCue;

    /** The farthest change of posture. */
    readonly offset: IAutoMovieMotionHumanSeatOffset;

    /**
     * How many times a cycle the body goes to the offset and as far to the other
     * side. When absent, it goes to the offset once a cycle and only comes back.
     *
     * @type uint32
     * @minimum 1
     */
    readonly swings?: number;
  };
}
