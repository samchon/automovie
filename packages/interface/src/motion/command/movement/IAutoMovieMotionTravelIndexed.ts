import type { IAutoMovieMotionStops } from "./IAutoMovieMotionStops";

/**
 * Move between stops under velocity, acceleration and jerk limits.
 *
 * Start with followers at rest. Each trip releases the current followers,
 * moves the driven joint, then engages the destination followers. Both
 * follower phases use minimum jerk over duration, including the initial
 * rest hold. Keep the final pose until the next trip. Refuse overlapping
 * trips, conflicting joint drives and missing stop indices.
 */
export interface IAutoMovieMotionTravelIndexed {
  readonly type: "indexed";
  readonly stops: IAutoMovieMotionStops;
  /**
   * Starting stop index.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly initial: number;
  readonly trips: readonly IAutoMovieMotionTravelIndexed.ITrip[];
  /**
   * Film seconds per follower phase.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;
  /**
   * Driven joint units per second.
   *
   * @exclusiveMinimum 0
   */
  readonly rate: number;
  /**
   * Driven joint units per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly acceleration: number;
  /**
   * Driven joint units per second cubed.
   *
   * @exclusiveMinimum 0
   */
  readonly jerk: number;
}

export namespace IAutoMovieMotionTravelIndexed {
  /** Name optional cues at the four phase boundaries in chronological order. */
  export interface ITrip {
    /** Film second at the start of release. */
    readonly start: number;
    /**
     * Destination stop index.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly to: number;
    readonly begin?: string;
    readonly depart?: string;
    readonly arrive?: string;
    readonly finish?: string;
  }
}
