import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentPathPoint } from "./IAutoMovieEnvironmentPathPoint";

/**
 * A walkable way over the ground, level across and even in grade between its
 * points.
 *
 * The height at a point of the ground is that of the nearest place on the plan of
 * the centre line, as `flatten_terrain_via_roadsegment_approx` of
 * godot-road-generator `7cbefde` (`terrain3d_road_connector.gd`) reads it.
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
   * Greatest climb or fall for each metre along the plan; no limit when absent. A
   * steeper piece is refused with its slope.
   *
   * @exclusiveMinimum 0
   */
  maximumSlope?: number;

  /** Its face; the ground's when absent. */
  finish?: IAutoMovieEnvironmentFinish;
}
