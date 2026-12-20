import type {
  AutoMovieVector2Tuple,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../../internal/planar-area/measureDoubledPlanarArea";
import { measurePlanarArea } from "../../internal/planar-area/measurePlanarArea";
import { measureTuplePlanarArea } from "../../internal/planar-area/measureTuplePlanarArea";

/** Measure the oriented area of a closed ring in its own XY plane. */
export namespace AutoMovieGeometryPlanarArea {
  /**
   * Measure a ring in square metres. The last corner joins the first.
   *
   * Counter-clockwise rings are positive. Self-crossings contribute their net
   * wound area. Fewer than three corners give zero. Inputs are finite points in
   * a single frame. The calculation reads them without modifying them.
   * Arithmetic uses binary64; an area that overflows it measures Infinity.
   *
   * @param points Ring corners in metres, in winding order.
   * @returns The signed enclosed area in square metres.
   */
  export function measure(points: readonly IAutoMoviePlanarPoint[]): number {
    return measurePlanarArea(points);
  }

  /**
   * Measure twice the signed area of a ring in square metres. Ring closure,
   * winding and degeneracy follow {@link measure}.
   *
   * @param points Ring corners in metres, in winding order.
   * @returns Twice the signed enclosed area in square metres.
   */
  export function measureDoubled(
    points: readonly IAutoMoviePlanarPoint[],
  ): number {
    return measureDoubledPlanarArea(points);
  }

  /**
   * Measure a ring of finite XY tuples in a common frame and unit. Ring
   * closure, winding and degeneracy follow {@link measure}.
   *
   * @param points Ring corners in winding order.
   * @returns The signed enclosed area in squared input units.
   */
  export function measureTuples(
    points: readonly Readonly<AutoMovieVector2Tuple>[],
  ): number {
    return measureTuplePlanarArea(points);
  }
}
