import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS } from "./PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS";
import { PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE } from "./PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE";

export function physicalCaptureRegionReachable(
  support: "left" | "right",
  footWidth: number,
  range: number,
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  // RobotSide.negateIfLeftSide(1.0): the fan opens away from the support.
  const sign: number = support === "left" ? -1 : 1;
  const points: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = [];
  for (
    let i: number = 0;
    i < PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS - 1;
    i++
  ) {
    const angle: number =
      (sign *
        PHYSICAL_CAPTURE_REGION_REACHABLE_REGION_CUTOFF_ANGLE *
        Math.PI *
        i) /
      (PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS - 2);
    const x: number = range * Math.cos(angle);
    let y: number = range * Math.sin(angle);
    if (Math.abs(y) < footWidth / 2) y = (sign * footWidth) / 2;
    points.push({ x, y });
  }
  points.push({ x: 0, y: (sign * footWidth) / 2 });
  return planarPolygonHull(points);
}
