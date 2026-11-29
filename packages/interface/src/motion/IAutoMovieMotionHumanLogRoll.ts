import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "./IAutoMovieMotionManner";

/**
 * Log-roll across the floor: the lying body, straight with the arms overhead,
 * rolls about its long axis toward one side, for a number of half turns or to a
 * named place, ending on the back or the front: a dodge on the ground, or the
 * stop, drop and roll of `stopDropRoll`.
 */
export type IAutoMovieMotionHumanLogRoll =
  | IAutoMovieMotionHumanLogRoll.IByHalfTurns
  | IAutoMovieMotionHumanLogRoll.ITo;

/** Companion types of {@link IAutoMovieMotionHumanLogRoll}. */
export namespace IAutoMovieMotionHumanLogRoll {
  /** A roll of a given number of half turns. */
  export interface IByHalfTurns extends IBase {
    /** Discriminant of the roll by half turns. */
    type: "halfTurns";

    /** How many half turns are rolled. */
    halfTurns: number;

    /** Never present: a counted roll names no floor point. */
    to?: never;
  }

  /** A roll to a named floor point. */
  export interface ITo extends IBase {
    /** Discriminant of the roll to a place. */
    type: "to";

    /** The floor point the pelvis rolls to, along the side rolled toward. */
    to: IAutoMovieVector3;

    /** Never present: the place sets the half turns. */
    halfTurns?: never;
  }

  /** The positions a log roll ends in. */
  export type End = "supine" | "prone";

  interface IBase {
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
