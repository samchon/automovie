import type { IAutoMovieMotionHumanSideRule } from "../../command/IAutoMovieMotionHumanSideRule";
import type { AutoMovieMotionHumanActionKey } from "../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * A phase timed from an event of the action the performer is entered from, such
 * as the interval between two blows of a combination.
 *
 * Counted from the action's start, the phase's event falls `interval` after
 * that event, whether the event has passed or is still ahead.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesEntered {
  /** The variant's tag. */
  type: "entered";

  /** The family of the action entered from that the timing continues. */
  family: AutoMovieMotionHumanActionKey;

  /** The event of that action the interval is counted from. */
  event: string;

  /**
   * The time between the two events. Give it by limb when the same limb acts
   * twice more slowly than two limbs in turn; zero when absent.
   */
  interval?:
    | IAutoMovieMotionHumanPhases.Length
    | IAutoMovieMotionHumanPhasesEntered.IByLimb;

  /**
   * The share of the resulting time that this phase takes, so that several
   * phases can divide it; the whole when absent.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  share?: number;

  /**
   * The shortest whole time, seconds. Without it, an interval that has already
   * passed takes `otherwise`.
   */
  least?: number;

  /** The phase's length when entered from any other action. */
  otherwise: IAutoMovieMotionHumanPhases.Length;
}

/** The intervals of {@link IAutoMovieMotionHumanPhasesEntered}. */
export namespace IAutoMovieMotionHumanPhasesEntered {
  /** An interval that depends on which limb acted before. */
  export interface IByLimb {
    /** The limb acting now. */
    limb: "hand" | "foot";

    /** The side acting now. */
    side: IAutoMovieMotionHumanSideRule;

    /** The interval when the same limb acts twice. */
    same: IAutoMovieMotionHumanPhases.Length;

    /** The interval when the two sides act in turn. */
    alternating: IAutoMovieMotionHumanPhases.Length;
  }
}
