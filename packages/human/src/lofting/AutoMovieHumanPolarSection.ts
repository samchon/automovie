import type { IAutoMovieHumanPolarSection } from "@automovie/interface";

import * as implementation from "../internal/loft-curves/humanPolarSection";

/**
 * Star-shaped closed section read in polar form about its area centroid,
 * the form a limb's construction works in: a neighbouring chain's ring
 * becomes the same radial function as the limb's own sections.
 */
export namespace AutoMovieHumanPolarSection {
  /** Area centroid and equivalent radius of a closed polygon `[x, z]`. */
  export function measure(
    polygon: IAutoMovieHumanPolarSection.MeasurePolygon,
  ): IAutoMovieHumanPolarSection.ISection {
    return implementation.measure(polygon);
  }

  /**
   * Farthest crossing of a ray from a point with a closed polygon.
   *
   * @param polygon Polygon `[x, z]`.
   * @param origin Ray origin.
   * @param angle Ray direction, the polar angle from +x toward +z.
   * @returns Distance along the ray, 0 when it meets nothing.
   */
  export function radius(
    polygon: IAutoMovieHumanPolarSection.RadiusPolygon,
    origin: IAutoMovieHumanPolarSection.RadiusOrigin,
    angle: number,
  ): number {
    return implementation.radius(polygon, origin, angle);
  }

  /**
   * Perimeter of the convex hull of a radial function about the origin: what
   * a tape measures round a section, bridging its hollows.
   *
   * @param radii Radii at uniform polar angles.
   */
  export function girth(radii: readonly number[]): number {
    return implementation.girth(radii);
  }
}
