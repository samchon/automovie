import type { IAutoMovieMotionHumanActionPlan } from "./IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionClock } from "./IAutoMovieMotionClock";
import type { IAutoMovieMotionHumanModifier } from "./IAutoMovieMotionHumanModifier";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";

/** Contracts used by composeMotionHumanAction. */
export namespace IAutoMovieMotionHumanComposeAutoMovieMotionHumanAction {
  /**
   * An action composed of part primitives over a base. What an action is
   * composed of.
   */
  export interface IProps {
    /** The plan whose posture the unclaimed channels keep; as long as the clock. */
    base: IAutoMovieMotionHumanActionPlan;

    /** The action's clock: its duration and its events. */
    clock: IAutoMovieMotionClock;

    /** The part primitives, in any order. */
    primitives: readonly IAutoMovieMotionHumanPrimitive[];

    /** The clock instant that is the action's decisive instant, when it has one. */
    contact?: string;

    /**
     * The act's lean that keeps its goals within reach
     * (`AutoMovieMotionHumanTrunk.within`), applied beneath the arms: after
     * every primitive that writes no arm and before those that do, so a
     * planned arm plans against the leaned trunk and the composed posture
     * carries the lean once. None when absent.
     */
    lean?: IAutoMovieMotionHumanModifier;
  }
}
