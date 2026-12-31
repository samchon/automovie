import type { IAutoMovieTimedOccupancy } from "./IAutoMovieTimedOccupancy";

/**
 * A check of a set's layout against when its volumes are used: furniture and
 * architecture, actors' swept routes, openings' travel during their beats and
 * camera envelopes during their shots, each occupied over its own film
 * interval.
 *
 * Read by `AutoMovieGeometryLayoutCheck.check`. Two volumes block each other only
 * while both are used, so a chair beside the unused end of a door's swing, or
 * a path two actors walk at different times, passes. Whether a target stays
 * visible in the picture is Render's to measure and is not judged here.
 */
export namespace IAutoMovieLayoutCheck {
  /** What to check. */
  export interface IRequest {
    /** The occupied volumes; ids are unique. */
    readonly items: readonly IItem[];

    /**
     * Overlaps meant to happen, such as an actor sitting in a chair while
     * seated. None when empty.
     */
    readonly allowances: readonly IAllowance[];
  }

  /** One volume occupied over one interval, and what it is. */
  export interface IItem extends IAutoMovieTimedOccupancy.IItem {
    /**
     * What occupies the volume, as a report names it: a chair, an actor, a
     * camera. No rule reads it; {@link frozen} states what the layout may move.
     */
    readonly role: string;

    /**
     * Whether the layout may not move it, as architecture and hero furniture.
     * Two frozen items are never reported against each other: the layout
     * cannot change either.
     */
    readonly frozen: boolean;
  }

  /** Two items allowed to overlap over a closed interval. */
  export interface IAllowance {
    /** One item's id. */
    readonly a: string;

    /** The other item's id. */
    readonly b: string;

    /** First film second the overlap is allowed. */
    readonly start: number;

    /** Last film second it is allowed, at least `start`. */
    readonly end: number;

    /** Why the overlap is meant. */
    readonly reason: string;
  }

  /** The verdict. */
  export interface IResult {
    /** Whether nothing blocks. */
    readonly pass: boolean;

    /** Every block, by `a`, then `b`, then `start`. */
    readonly blocks: readonly IBlock[];

    /** How many pairs share a time, and what became of the overlapping ones. */
    readonly counts: ICounts;
  }

  /**
   * Two items in the same place at the same time, over an interval no
   * allowance covers.
   */
  export interface IBlock {
    /** The lower id, in code-unit order. */
    readonly a: string;

    /** The higher id. */
    readonly b: string;

    /** First second of the block. */
    readonly start: number;

    /** Last second of the block. */
    readonly end: number;

    /** Which items block and when, in words. */
    readonly reason: string;
  }

  /** The pairs of a check, counted by time and by why an overlap is no block. */
  export interface ICounts extends IAutoMovieTimedOccupancy.ICounts {
    /**
     * Overlapping pairs of two frozen items, not reported.
     *
     * @type uint
     */
    readonly frozen: number;

    /**
     * Overlapping pairs wholly covered by allowances.
     *
     * @type uint
     */
    readonly allowed: number;
  }
}
