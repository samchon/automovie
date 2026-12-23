import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanPreparedPart } from "../../performance/IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanLogRollByHalfTurns } from "../locomotion/IAutoMovieMotionHumanLogRollByHalfTurns";
import type { IAutoMovieMotionHumanLogRollTo } from "./IAutoMovieMotionHumanLogRollTo";

/**
 * Log-roll across the floor: the lying body, straight with the arms overhead,
 * rolls about its long axis toward one side, for a number of half turns or to a
 * named place, ending on the back or the front: a dodge on the ground, or the
 * stop, drop and roll of `stopDropRoll`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanLogRoll =
  | IAutoMovieMotionHumanLogRollByHalfTurns
  | IAutoMovieMotionHumanLogRollTo;

/** Companion types of {@link IAutoMovieMotionHumanLogRoll}. */
export namespace IAutoMovieMotionHumanLogRoll {
  /** The clock and parts to pass to `AutoMovieMotionHumanAuthoring.prepareResult`. */
  export interface IPrepared {
    /** `rolling` at the start, `rolled` and `settled` at the end. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** The lying base carried through the roll. */
    base: IAutoMovieMotionHumanPreparedPart;

    /** The pelvis path, long-axis turn and grounded joint motion. */
    part: IAutoMovieMotionHumanPreparedPart;
  }

  /** The positions a log roll ends in. */
  export type End = "supine" | "prone";

  /** The fields every log-roll variant shares. */
  export interface IBase {
    /** Authored duration of the complete roll, in local seconds before manner scaling. */
    seconds: number;

    /** The side of the body rolled toward. */
    toward: AutoMovieHumanSide;

    /**
     * The position the roll ends in, which a place rounds its half turns to;
     * whichever the count reaches when absent.
     */
    end?: End;

    /** How fast the body rolls. */
    manner?: IAutoMovieMotionManner;
  }
}
