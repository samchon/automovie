/**
 * A straight line along one axis of the repeat's frame: slats, bars, strings,
 * cords. Each copy's frame is moved along it and not turned.
 *
 * The copies share the stated `length`, or without one stand at the repeat's
 * `spacing`. Follows `GridLocations` of build123d's `build_common.py`.
 */
export interface IAutoMovieModelCourseLine {
  /** Discriminator. */
  type: "line";

  /** The axis it runs along, in the direction the copies are numbered. */
  along: "x" | "y" | "z";

  /**
   * The point of the line that lies at the repeat's frame: its start, its middle
   * or its end.
   */
  align: "min" | "center" | "max";

  /**
   * Length the copies share, metres. Without it the line reaches from the first
   * copy to the last.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * How the copies share `length`, as CSS distributes content: `"between"` puts
   * the first and the last on its ends, and `"around"` keeps half a step before
   * the first and after the last.
   *
   * @default "between"
   */
  space?: "between" | "around";
}
