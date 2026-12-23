import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * A flat-faced ellipsoid, or a sector of one about local Y, as one convex cell: a
 * shrub's crown, a pebble, a cushion. Its centre is the part's origin.
 *
 * Follows `ellipsoid` of OpenJSCAD's `primitives/ellipsoid.js`.
 */
export interface IAutoMovieModelShapeEllipsoid {
  /** Discriminator. */
  type: "ellipsoid";

  /** Semi-axes, metres, all positive. */
  radii: Readonly<Record<"x" | "y" | "z", number>>;

  /**
   * Bands from the lower pole to the upper. Absent, the fewest that stay within a
   * millimetre of the surface and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 2
   */
  latitudes?: number;

  /**
   * Flat sectors around Y, over `arc`; chosen as `latitudes` are when absent.
   *
   * @type uint32
   * @minimum 1
   */
  longitudes?: number;

  /**
   * The sector it covers, at most half a turn unless it is whole; the whole
   * ellipsoid when absent.
   */
  arc?: IAutoMovieModelShapeTube.IArc;
}
