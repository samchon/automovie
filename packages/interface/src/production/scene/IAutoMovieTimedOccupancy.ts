import type { IAutoMovieWorldBounds } from "./IAutoMovieWorldBounds";

/**
 * Volumes that are occupied over film-time intervals, such as an actor's swept
 * route, an opening's travel during a beat or a camera envelope during a shot,
 * and the pairs of them that overlap in both time and space.
 *
 * Read by `AutoMovieGeometryTimedOccupancy.join`, which tests geometry only for
 * pairs whose intervals meet, so items that never coexist are never compared.
 */
export namespace IAutoMovieTimedOccupancy {
  /** One volume occupied over one interval. */
  export interface IItem {
    /** Unique id; pairs name items by it. */
    readonly id: string;

    /** First film second it is occupied, finite. */
    readonly start: number;

    /** Last film second it is occupied, finite and at least `start`. */
    readonly end: number;

    /** The world volume it occupies throughout, in metres; `min` ≤ `max` on every axis. */
    readonly bounds: IAutoMovieWorldBounds;
  }

  /**
   * Two items whose closed intervals and closed boxes both meet, so items that
   * only touch in time or space are a pair.
   */
  export interface IPair {
    /** The lower id, in code-unit order. */
    readonly a: string;

    /** The higher id. */
    readonly b: string;

    /** First second both are occupied: the later start. */
    readonly start: number;

    /** Last second both are occupied: the earlier end. */
    readonly end: number;
  }

  /** The overlapping pairs and the work spent finding them. */
  export interface IResult {
    /** Every overlapping pair, by `a`, then `b`. */
    readonly pairs: readonly IPair[];

    /** The work the join took. */
    readonly counts: ICounts;
  }

  /** The work a join took. */
  export interface ICounts {
    /**
     * Pairs whose boxes were compared because their intervals may meet.
     *
     * @type uint
     */
    readonly tested: number;

    /**
     * Pairs never compared because the sweep proved their intervals disjoint;
     * `tested + skipped` is every unordered pair of items.
     *
     * @type uint
     */
    readonly skipped: number;
  }
}
