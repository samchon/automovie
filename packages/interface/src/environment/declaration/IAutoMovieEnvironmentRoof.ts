import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentLevel } from "./IAutoMovieEnvironmentLevel";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/**
 * A roof of planes that climb inward from the edges of its outline. At each point
 * the lowest plane holds.
 *
 * One edge that climbs makes a lean-to, two opposite edges a gable, all edges a
 * hip, and a climb of 0 a flat roof. The outer walls of the storey below run up to
 * its underside, so a gable is closed where a wall stands under it.
 */
export interface IAutoMovieEnvironmentRoof {
  /** Id, unique among the building's roofs. */
  id: string;

  /**
   * Its area on the building's plan, with whatever stands out beyond the walls. It
   * is convex and without holes. A roof over another area is left out with a finding:
   * give one for each convex part.
   */
  outline: IAutoMovieEnvironmentOutline;

  /**
   * Climb for each metre inward from an edge, under the edge's name in the outline.
   * From an edge that is not named here no plane climbs.
   */
  slopes: Readonly<Record<string, number>>;

  /**
   * Height of its underside at the edges that climb, above the building's origin,
   * metres. Absent, the upper side of the highest ceiling slab.
   */
  height?: number;

  /**
   * Thickness measured upright, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /** Pieces of one roof plane each, projected onto the building's XZ plan as x and y in metres. */
  readonly releases?: readonly IAutoMovieEnvironmentLevel.IRelease[];

  /** Its faces; the building's when absent. */
  finish?: IAutoMovieEnvironmentFinish;
}
