import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanLogRollByHalfTurns } from "./IAutoMovieMotionHumanLogRollByHalfTurns";
import type { IAutoMovieMotionHumanLogRollTo } from "./IAutoMovieMotionHumanLogRollTo";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Log-roll across the floor: the lying body, straight with the arms overhead,
 * rolls about its long axis toward one side, for a number of half turns or to a
 * named place, ending on the back or the front: a dodge on the ground, or the
 * stop, drop and roll of `stopDropRoll`.
 */
export type IAutoMovieMotionHumanLogRoll =
  | IAutoMovieMotionHumanLogRollByHalfTurns
  | IAutoMovieMotionHumanLogRollTo;

/** Companion types of {@link IAutoMovieMotionHumanLogRoll}. */
export namespace IAutoMovieMotionHumanLogRoll {
  /** The positions a log roll ends in. */
  export type End = "supine" | "prone";

  /** The fields every log-roll variant shares. */
  export interface IBase {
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
