import {
  AutoMovieGeometrySwivelArcs as Arcs,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Point } from "@automovie/interface";

// ik-geo a3a1675, matlab/+subproblem/sp_3.m:1-27 and
// +subproblem_setups/sp_3.m:3-32. Expanding |Ry(angle) p - q|² makes
// squared reach a sinusoid. Check only the yaw interval the hold visits,
// including a cut before either extremum. The downward pole also requires
// nonzero horizontal separation from the supporting shoulder.
export function cradleSupportReach(
  pivot: Point, shoulder: Point, wrist: Point,
  upper: number, lower: number, extent: number, cycles: number,
): boolean {
  const p: Point = V.subtract(wrist, pivot);
  const q: Point = V.subtract(shoulder, pivot);
  const peak: number = Math.asin(extent) * Rotation.RAD2DEG;
  const stop: number = cycles < 0.75
    ? Math.asin(extent * Math.sin(2 * Math.PI * cycles)) * Rotation.RAD2DEG
    : -peak;
  const low: number = cycles <= 0.5 ? 0 : stop;
  const high: number = cycles < 0.25 ? stop : peak;
  const a: number = p.x * p.x + p.z * p.z + q.x * q.x + q.z * q.z;
  const b: number = -2 * (p.x * q.x + p.z * q.z);
  const c: number = -2 * (p.z * q.x - p.x * q.z);
  const least: number = Arcs.prepareLowest({ a, b, c })(low, high);
  const most: number = -Arcs.prepareLowest({ a: -a, b: -b, c: -c })(low, high);
  const vertical: number = p.y - q.y;
  return least > 0 && Math.hypot(vertical, Math.sqrt(least)) >= Math.abs(upper - lower) &&
    Math.hypot(vertical, Math.sqrt(most)) <= upper + lower;
}
