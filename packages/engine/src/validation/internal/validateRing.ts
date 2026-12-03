import { IAutoMovieVector3 } from "@automovie/interface";
import type {
  IAutoMovieFootprintRing,
  IAutoMovieViolationCollector,
} from "@automovie/interface";
import { AutoMovieEnginePlanarGeometry } from "../../architecture/AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineSpace } from "../../space";
import { MIN_RING_DOUBLE_AREA } from "./MIN_RING_DOUBLE_AREA";

/*
 * Check at least three points, absolute double area
 * above1e-9 and polygon simplicity.
 *
 * FootprintRing produces plan/area once and polygonIsSimple owns crossing
 * admission.
 *
 * Y is ignored and the fixed area threshold is an absolute square-metre policy,
 * not exact zero classification.
 *
 * Null prevents invalid rings from entering later containment comparisons.
 *
 * P points require linear area work and quadratic simplicity checks.
 *
 * The admitted ring is reused by containment/contact owners.
 *
 * Only a ring descriptor returns; points are borrowed and the collector owns
 * faults.
 */
export function validateRing(
  points: readonly IAutoMovieVector3[],
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): IAutoMovieFootprintRing | null {
  if (points.length < 3) {
    collector.push(
      "type",
      path,
      `a ${label} needs at least 3 points, but had ${points.length}`,
      points.length,
    );
    return null;
  }
  const ring: IAutoMovieFootprintRing =
    AutoMovieEngineSpace.footprintRing(points);
  if (Math.abs(ring.doubleArea) <= MIN_RING_DOUBLE_AREA) {
    collector.push(
      "type",
      path,
      `${label} points enclose no area: they are collinear or double back over one another`,
      points,
    );
    return null;
  }
  if (!AutoMovieEnginePlanarGeometry.polygonIsSimple(ring.plan)) {
    collector.push(
      "type",
      path,
      `${label} crosses itself, so it has no inside for the ground query to answer with`,
      points,
    );
    return null;
  }
  return ring;
}
