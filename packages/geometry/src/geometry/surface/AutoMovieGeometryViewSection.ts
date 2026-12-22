import type {
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieGeometryError,
  IAutoMoviePolarSector,
  IAutoMovieQuarters,
  IAutoMovieResult,
  IAutoMovieViewSection,
} from "@automovie/interface";

import * as implementation from "../../internal/conic/engineViewSection";

/**
 * One source section from four exact support extents and conic shoulders.
 *
 * Each rational quarter touches its two support lines with zero radial slope.
 * Its shoulder r has weight w=r/(1-r), with r=sqrt(2)-1 giving an ellipse.
 * Adjacent quarters keep their existing shared curvature, the smaller own
 * endpoint curvature. Incompatible ends use the convex rational G2
 * construction, with a same-ray error bound of 1e-7 times the short extent and
 * support vanishing with curvature contrast.
 *
 * The conic is read directly. The knot list is a quadrature/inspection
 * partition, not a polar Hermite replacement. Girth measures the same rational
 * pieces with bounded native quadrature and geometric end enclosures. Four
 * exact guides and shoulder points retain their input ownership.
 */
export namespace AutoMovieGeometryViewSection {
  /** The conic shoulder of the ellipse, `sqrt(2) - 1`. */
  export const ELLIPSE = implementation.ELLIPSE;

  /**
   * Prepare only the source and its observation partition; leave measures at
   * zero.
   */
  export function bare(
    box: IAutoMovieViewSection.IBox,
    shoulders: IAutoMovieQuarters<number>,
  ): IAutoMovieViewSection.ISection {
    return implementation.bare(box, shoulders);
  }

  /**
   * Actual source radius and its two angular derivatives at any periodic angle.
   *
   * @throws Error for a failed source or a phase without an admitted ray.
   */
  export function radius(
    section: IAutoMovieViewSection.ISection,
    phi: number,
  ): IAutoMoviePolarSector.Jet {
    return implementation.radius(section, phi);
  }

  /**
   * Two actual native target-refinement observations of the same mapped source.
   *
   * An unavailable native length is reported with its metric.
   */
  export function measure(
    section: IAutoMovieViewSection.ISection,
    axisScale?: IAutoMovieViewSection.IAxisScale,
  ): IAutoMovieResult<IAutoMovieCurveLengthMeasurement64, IAutoMovieGeometryError, null> {
    return implementation.measure(section, axisScale);
  }
}
