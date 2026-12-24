/**
 * Which joints carry a sweep: one for each control of its spine, and any number with
 * their shares for each station.
 */
export interface IAutoMovieSweepBinding {
  /** The joint that carries each control of the spine, in their order. */
  points: string[];

  /**
   * What turns each station, in their order. Of several joints the station takes the
   * rotation between theirs that their shares weigh, each taken on the side nearer to
   * the first.
   */
  stations: IAutoMovieSweepBinding.IShare[][];
}

/** Named shapes of `IAutoMovieSweepBinding`. */
export namespace IAutoMovieSweepBinding {
  /** One of the joints that turn a station. */
  export interface IShare {
    /** Id of the joint. */
    joint: string;

    /**
     * How much of the turn it gives, against the other shares of the station.
     *
     * @exclusiveMinimum 0
     */
    weight: number;
  }
}
