import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentPathPoint } from "./IAutoMovieEnvironmentPathPoint";

/**
 * A walkable way over the ground, level across and even in grade between its
 * bends.
 *
 * Each bend is a level landing at its point's height, with mitred borders. It
 * takes the tangent of half the turn times half the width, margin included, off
 * both legs beside it, and a leg that this leaves no length is refused. The way
 * ends at its first and last points, without a margin beyond them.
 *
 * It may end on an `open` pad, as at the door of the building that stands there,
 * but crosses no hole, open pad or water.
 */
export interface IAutoMovieEnvironmentPath {
  /** Id, unique among the terrain's pads, paths, waters and points. */
  id: string;

  /**
   * The centre line, neighbours at different places of the plan.
   *
   * @minItems 2
   */
  points: readonly IAutoMovieEnvironmentPathPoint[];

  /**
   * Full width, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /** How the ground returns to the relief beside it. */
  grade: IAutoMovieEnvironmentGrade;

  /**
   * Greatest climb or fall for each metre along the plan, 0 for a level way; no
   * limit of its own when absent. A steeper leg is refused with its slope, and so
   * is one that climbs as steeply as its grade's cut or fill.
   *
   * @minimum 0
   */
  maximumSlope?: number;

  /** Its face; the ground's when absent. */
  finish?: IAutoMovieEnvironmentFinish;
}
