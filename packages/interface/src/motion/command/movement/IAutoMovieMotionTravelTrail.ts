/** Segments that follow one another along the path the root runs on. */
export interface IAutoMovieMotionTravelTrail {
  /** The following segments. */
  readonly type: "trail";

  /**
   * The segments, head to tail, the first led by the root's point.
   *
   * @minItems 1
   */
  readonly links: readonly IAutoMovieMotionTravelTrail.ILink[];
}

/** Segments of {@link IAutoMovieMotionTravelTrail}. */
export namespace IAutoMovieMotionTravelTrail {
  /** One rigid segment. */
  export interface ILink {
    /** The segment's id. */
    readonly id: string;

    /**
     * From its leading to its trailing point, both on the path, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** To the next segment's leading point, metres; 0 when absent. */
    readonly gap?: number;
  }
}
