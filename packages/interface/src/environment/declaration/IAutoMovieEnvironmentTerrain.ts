import type { IAutoMovieEnvironmentArea } from "./IAutoMovieEnvironmentArea";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGroundPoint } from "./IAutoMovieEnvironmentGroundPoint";
import type { IAutoMovieEnvironmentPad } from "./IAutoMovieEnvironmentPad";
import type { IAutoMovieEnvironmentPath } from "./IAutoMovieEnvironmentPath";
import type { IAutoMovieEnvironmentPlanting } from "./IAutoMovieEnvironmentPlanting";
import type { IAutoMovieEnvironmentRegion } from "./IAutoMovieEnvironmentRegion";
import type { IAutoMovieEnvironmentRelief } from "./IAutoMovieEnvironmentRelief";
import type { IAutoMovieEnvironmentStream } from "./IAutoMovieEnvironmentStream";
import type { IAutoMovieEnvironmentWater } from "./IAutoMovieEnvironmentWater";

/**
 * One rectangular parcel of ground from the origin along `+X` and `+Z`. Its frame
 * may stand and turn anywhere, but stays upright.
 *
 * One rule gives the height at every point: the relief, cut and filled around the
 * pads, the paths and the water. Contact and placement read that rule, and only
 * the drawn mesh samples it. Where two grades ask for different heights at one
 * point, a finding gives both ids and the difference.
 *
 * Anchors lie on the finished ground with `+Y` up:
 *
 * - `pads/<pad>`: the middle of its area, turned as the frame that the area lies
 *   in.
 * - `paths/<path>/start` and `paths/<path>/end`: its ends, with `+Z` along the path.
 * - `amenities/<point>`: the point, turned by its heading.
 *
 * Its surfaces are `ground`, `regions/<region>`, `water/<water>`,
 * `streams/<stream>` and `paths/<path>/<index>` for a path with a finish of its
 * own. Where waters and holes part the ground or a region, its further pieces bear
 * its name with `/2`, `/3` and so on.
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

  /** Areas made level. */
  pads?: readonly IAutoMovieEnvironmentPad[];

  /** Graded ways. */
  paths?: readonly IAutoMovieEnvironmentPath[];

  /** Still waters. */
  water?: readonly IAutoMovieEnvironmentWater[];

  /** Waters that flow, also into one another, into still waters and over the border. */
  streams?: readonly IAutoMovieEnvironmentStream[];

  /**
   * Areas of another finish at the same height. They share no more than a border.
   * Holes, open pads and waters cut them.
   */
  regions?: readonly IAutoMovieEnvironmentRegion[];

  /**
   * Areas without ground. They and the open pads lie apart from each other and from
   * the waters.
   */
  holes?: readonly IAutoMovieEnvironmentArea[];

  /** Areas of plants. */
  plantings?: readonly IAutoMovieEnvironmentPlanting[];

  /** Points of the ground on which other entries stand. */
  amenities?: readonly IAutoMovieEnvironmentGroundPoint[];

  /**
   * Declared border seams joining this parcel with neighbouring terrain parcels
   * along shared edges (#8816).
   */
  borders?: readonly IAutoMovieEnvironmentTerrain.IBorder[];

  /**
   * Optional enclosed region paths whose volumes hollow this terrain (#8838).
   */
  hollows?: readonly (readonly [string, ...string[]])[];
}

export namespace IAutoMovieEnvironmentTerrain {
  /** Edge of a rectangular terrain parcel in its local axes. */
  export type Edge = "minX" | "maxX" | "minZ" | "maxZ";

  /** One seam joining two neighbouring terrain parcels (#8816). */
  export interface IBorder {
    /** Edge of this parcel participating in the seam. */
    readonly edge: IAutoMovieEnvironmentTerrain.Edge;
    /** Path to the neighbouring terrain entry. */
    readonly neighbor: readonly [string, ...string[]];
    /** Matching edge on the neighbouring parcel. */
    readonly neighborEdge: IAutoMovieEnvironmentTerrain.Edge;
    /** Which parcel sets seam elevation or whether both blend across `blendWidth`. */
    readonly heightRule: "self" | "neighbor" | "blend";
    /**
     * Blend strip width in metres when `heightRule` is `"blend"`.
     *
     * @exclusiveMinimum 0
     */
    readonly blendWidth?: number;
  }
}
