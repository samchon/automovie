import type { IAutoMovieEnvironmentArea } from "./IAutoMovieEnvironmentArea";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGroundPoint } from "./IAutoMovieEnvironmentGroundPoint";
import type { IAutoMovieEnvironmentPad } from "./IAutoMovieEnvironmentPad";
import type { IAutoMovieEnvironmentPath } from "./IAutoMovieEnvironmentPath";
import type { IAutoMovieEnvironmentPlanting } from "./IAutoMovieEnvironmentPlanting";
import type { IAutoMovieEnvironmentRegion } from "./IAutoMovieEnvironmentRegion";
import type { IAutoMovieEnvironmentRelief } from "./IAutoMovieEnvironmentRelief";
import type { IAutoMovieEnvironmentWater } from "./IAutoMovieEnvironmentWater";

/**
 * One rectangular parcel of ground from the origin along `+X` and `+Z`. Its frame
 * may be shifted but not turned.
 *
 * One rule gives the height at every point: the relief, cut and filled around the
 * pads, the paths and the water. Contact and placement read that rule, and only
 * the drawn mesh samples it. Two grades that ask for different heights at one
 * point are refused with both ids and the difference.
 *
 * Anchors lie on the finished ground with `+Y` up: `<pad>`, `<path>/start`,
 * `<path>/end` with `+Z` along the path, and `<point>`.
 */
export interface IAutoMovieEnvironmentTerrain {
  /** Discriminator. */
  type: "terrain";

  /**
   * Size along `+X`, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size along `+Z`, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /** The ground before any grading. */
  relief: IAutoMovieEnvironmentRelief;

  /** The ground's own face. */
  finish: IAutoMovieEnvironmentFinish;

  /**
   * Greatest height between the drawn mesh and the height rule, metres.
   *
   * @exclusiveMinimum 0
   */
  tolerance: number;

  /** Areas made level. Ids are unique among pads, paths, waters and points. */
  pads?: readonly IAutoMovieEnvironmentPad[];

  /** Graded ways. */
  paths?: readonly IAutoMovieEnvironmentPath[];

  /** Still waters. */
  waters?: readonly IAutoMovieEnvironmentWater[];

  /** Areas of another finish at the same height, apart from each other. */
  regions?: readonly IAutoMovieEnvironmentRegion[];

  /** Areas without ground, strictly inside the parcel. */
  holes?: readonly IAutoMovieEnvironmentArea[];

  /** Areas of plants. */
  plantings?: readonly IAutoMovieEnvironmentPlanting[];

  /** Points of the ground on which other entries stand. */
  points?: readonly IAutoMovieEnvironmentGroundPoint[];
}
