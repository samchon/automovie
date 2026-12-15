import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** The plan's unit motion axes in the caller's frame. */
export interface IPhysicalIcpControllerMotionAxesResult {
  x: AutoMovieCorePhysicalPlanarPolygon.IPoint;
  y: AutoMovieCorePhysicalPlanarPolygon.IPoint;
}
