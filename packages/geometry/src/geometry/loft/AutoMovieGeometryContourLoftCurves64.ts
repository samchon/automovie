import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import * as implementation from "../../internal/loft/engineContourLoftCurves64";
import type { IAutoMovieContourLoftCurves64 } from "../curve/IAutoMovieContourLoftCurves64";

/**
 * Curve sampling and oriented slit construction for a generic closed-section
 * loft. The input cubic coefficients remain authoritative; emitted polygons are
 * downstream tessellation.
 */
export namespace AutoMovieGeometryContourLoftCurves64 {
  /**
   * Builds the cyclic arclength chart without rescaling any physical
   * coordinate.
   */
  export function curve(
    points: AutoMovieVector3Tuple[],
  ): IAutoMovieContourLoftCurves64.ICurve {
    return implementation.curve(points);
  }

  /** Evaluates one periodic, normalized arclength phase on a closed polygon. */
  export function at(
    c: IAutoMovieContourLoftCurves64.ICurve,
    phase: number,
  ): AutoMovieVector3Tuple {
    return implementation.at(c, phase);
  }

  /**
   * Samples equal physical arclengths for geometric correspondence.
   *
   * @throws RangeError if the count is not an array length or the offset is nonfinite.
   */
  export function sample(
    c: IAutoMovieContourLoftCurves64.ICurve,
    count: number,
    offset: number = 0,
  ): AutoMovieVector3Tuple[] {
    return implementation.sample(c, count, offset);
  }

  /**
   * Returns the arithmetic centre of the supplied samples in their common
   * frame.
   */
  export function centroid(
    points: AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple {
    return implementation.centroid(points);
  }

  /**
   * Materialize a compact source leaf through its original De Casteljau half
   * path.
   */
  export function controls(
    leaf: IAutoMovieContourLoftCurves64.ILeaf,
  ): AutoMovieVector3Tuple[] {
    return implementation.controls(leaf);
  }

  /**
   * Partition one source restriction under the unchanged physical chord
   * condition. Exact restrictions of an already qualified explicit net may
   * carry deeper ancestry without requiring another adaptive half subdivision.
   * The thirty-level limit still refuses additional adaptive work, not an
   * already satisfied bound.
   */
  export function partition(
    leaf: IAutoMovieContourLoftCurves64.ILeaf,
    toleranceMm: number,
    maxLeaves?: number,
  ): IAutoMovieContourLoftCurves64.ILeaf[] {
    return implementation.partition(leaf, toleranceMm, maxLeaves);
  }

  /**
   * Whether physical samples span an affine plane rather than one line or
   * point.
   */
  export function hasArea(points: readonly AutoMovieVector3Tuple[]): boolean {
    return implementation.hasArea(points);
  }

  /**
   * De Casteljau subdivision bounds chord error and retains a two-dimensional
   * closed boundary.
   */
  export function tessellate(
    primitive: IAutoMovieCubicBezierCurve64,
    toleranceMm: number,
    maxLeaves?: number,
  ): IAutoMovieContourLoftCurves64.IKnot[] {
    return implementation.tessellate(primitive, toleranceMm, maxLeaves);
  }

  /** Start away from duplicated branch slits, whose nearest seam has two sheets. */
  export function exterior(
    points: AutoMovieVector3Tuple[],
  ): AutoMovieVector3Tuple[] {
    return implementation.exterior(points);
  }
}
