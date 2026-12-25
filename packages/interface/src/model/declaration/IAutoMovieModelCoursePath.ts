/**
 * A path of straights and arcs, square to the `+Y` of the repeat's frame: the round of an
 * escalator's steps, the track around the wheels of a tank, the rail of a sectional door.
 *
 * It starts at the repeat's frame toward its `+Z`, and each piece goes on where the one
 * before it ends, in the same direction. The copies stand one `spacing` apart, measured
 * along it. A closed path holds as many as its length gives, and the last one stands nearer
 * to the first where they do not divide it. An open one holds as many as fit from its start,
 * or `count` of them.
 *
 * Each copy's frame is turned about `+Y` until `+Z` runs along the path.
 */
export interface IAutoMovieModelCoursePath {
  /** Discriminator. */
  type: "path";

  /**
   * The pieces in order.
   *
   * @minItems 1
   */
  pieces: readonly (
    | IAutoMovieModelCoursePath.IStraight
    | IAutoMovieModelCoursePath.IArc
  )[];

  /** States that it ends where it starts and runs on from there. */
  closed?: true;

  /** Whether each copy turns with the path. False, it keeps the direction of the repeat's frame. */
  turns?: boolean;

  /**
   * How long a copy is that lies on the path with both of its ends, such as the stiff link of
   * a chain or the pallet of a walkway, metres. Its frame is then the middle between the two
   * places half this length before and behind it along the path, with `+Z` from the one to the
   * other. On an arc that middle lies inside of the path. Beyond an open end the path goes
   * straight on. Absent, a copy lies on the path with its own origin alone, such as a car that
   * hangs from one point.
   *
   * @exclusiveMinimum 0
   */
  link?: number;
}
export namespace IAutoMovieModelCoursePath {
  /** A straight piece. */
  export interface IStraight {
    /**
     * How far it goes, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;
  }

  /** A piece of a circle. */
  export interface IArc {
    /**
     * Radius, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /** Degrees by which the path turns, positive from `+Z` toward `+X`, and not 0. */
    turn: number;
  }
}
