import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** The plan's unit motion axes in the caller's frame. */
export interface IPhysicalIcpControllerMotionAxesResult {
  x: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  y: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
}
