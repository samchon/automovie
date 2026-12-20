/** Indexed positions and the joints that engage at each position. */
export interface IAutoMovieMotionStops {
  /** Driven joint. */
  readonly link: string;
  /**
   * Coordinates in the joint's unit. References are zero-based.
   *
   * @minItems 1
   */
  readonly values: readonly number[];
  /** Omit when only the driven joint moves. */
  readonly followers?: readonly IAutoMovieMotionStops.IFollower[];
}

export namespace IAutoMovieMotionStops {
  /** One follower's coordinates in its own joint unit. */
  export interface IFollower {
    readonly link: string;
    /**
     * Index of the stop that engages this joint. Omit for every stop.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly stop?: number;
    readonly engaged: number;
    readonly rest: number;
  }
}
