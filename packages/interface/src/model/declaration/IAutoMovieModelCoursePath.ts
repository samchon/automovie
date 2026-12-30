/**
 * A path of straights and arcs, square to the `+Y` of the repeat's frame: the round of an
 * escalator's steps, the track around the wheels of a tank, the rail of a sectional door.
 *
 * It starts at the repeat's frame toward its `+Z`, and each piece goes on where the one
 * before it ends, in the same direction. Unless the copies share ends, measure their
 * spacing along the path. Fixed spacing can leave a shorter last interval on a closed
 * path. An open path holds as many copies as fit from its start or the given `count`.
 *
 * By default, `+Z` follows the path tangent at a point or the chord of a rigid link.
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
   * Straight distance in metres between the two ends of a rigid link.
   *
   * Use a length shorter than the path. The frame origin lies midway
   * along the chord. By default its ends lie
   * equal distances along the path before and after the copy's station.
   * Beyond either open end the path continues straight. Without `link`,
   * only the frame origin follows the path.
   *
   * @exclusiveMinimum 0
   */
  link?: number;

  /**
   * Join each link's front end to the next link's rear end.
   *
   * At rest the first rear end lies half a `link` before the path starts.
   * Travel moves that end along the path. From each rear end, take the
   * first point ahead at straight-line distance `link` as the front end.
   * The frame's `+Z` points from rear to front.
   *
   * Supply `link` and an explicit `count`. Omit `spacing` or set it to
   * `link`. Keep turns enabled and both the path and travel open. The
   * available travel in metres is the path length minus `(count - 1) * link`
   * and must be nonnegative. Without `sharedEnds`, each link is centred
   * independently.
   */
  sharedEnds?: true;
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
