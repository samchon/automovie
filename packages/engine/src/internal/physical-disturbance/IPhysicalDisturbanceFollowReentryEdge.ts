import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** A support's edge: start, direction and the side its centroid is on. */
export interface IPhysicalDisturbanceFollowReentryEdge {
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  sign: number;
}
