import type { AutoMovieModelSpace } from "./AutoMovieModelSpace";

/**
 * A straight line along one axis of the repeat's frame: slats, bars, strings,
 * cords. Each copy's frame is moved along it and not turned.
 *
 * - `length` and a `count` share the length by `space`.
 * - `length` and a `spacing` of `most` or `least` let the limit give the count.
 * - A `count` at a `spacing` in metres reaches from the first copy to the last.
 * - `length` and a `spacing` in metres hold as many copies as fit, the last on
 *   its end where the steps divide it; with `space: "start"`, one at the start
 *   of each step and none on its end: flat bars every brace below a ceiling.
 *
 * Follows `GridLocations` of build123d's `build_common.py`, with the spacing
 * modes of a path array in FreeCAD's `patharray.py`.
 */
export interface IAutoMovieModelCourseLine {
  /** Discriminator. */
  type: "line";

  /** The axis it runs along, in the direction the copies are numbered. */
  along: "x" | "y" | "z";

  /**
   * The point of the line that lies at the repeat's frame: its start, its middle
   * or its end. Copies at a spacing in metres count from the first to the last.
   */
  align: "min" | "center" | "max";

  /**
   * Length the copies share, metres.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * How the copies share `length`; beside a spacing in metres, only `"start"`.
   *
   * @default "between"
   */
  space?: AutoMovieModelSpace;
}
