import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * A wall between two flat-faced ellipsoids, over a part of their latitudes and
 * longitudes: a helmet's bowl, a lamp's shade, a vault. Its centre is the part's
 * origin.
 *
 * Each sector of each band is one convex cell, in order of bands from low to high
 * and then of angle from `+X` toward `+Z`.
 *
 * Follows `sphere` of CadQuery's `cq.py`, whose three angles cut a sphere the
 * same way.
 */
export interface IAutoMovieModelShapeDome {
  /** Discriminator. */
  type: "dome";

  /** Outer semi-axes, metres, all positive. */
  radii: Readonly<Record<"x" | "y" | "z", number>>;

  /**
   * Thickness inward from `radii`, metres, square to the faces. The inner surface
   * is the outer one made smaller about the centre, so on an oval this is the
   * least thickness round the whole ellipsoid, and domes of equal `radii`, steps
   * and `wall` meet in one surface.
   *
   * @exclusiveMinimum 0
   */
  wall: number;

  /** The band of latitudes it covers, degrees from -90 to 90; 90 closes it above. */
  latitude: IAutoMovieModelShapeTube.IArc;

  /**
   * Equal bands over `latitude`. Absent, the fewest that stay within a millimetre
   * of the surface and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  latitudes?: number;

  /**
   * Flat sectors around Y, over `arc`; chosen as `latitudes` are when absent.
   *
   * @type uint32
   * @minimum 1
   */
  longitudes?: number;

  /** Part of the circle it covers; the whole circle from `+X` when absent. */
  arc?: IAutoMovieModelShapeTube.IArc;

  /**
   * What lies on the ellipsoid of `radii`: the corners, or the middles of the
   * outer faces, so that a ball `wall` smaller fits inside; `vertex` when absent.
   */
  touch?: "vertex" | "face";
}
