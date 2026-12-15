import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** A support's edge: start, direction and the side its centroid is on. */
export interface IPhysicalDisturbanceFollowReentryEdge {
  a: AutoMovieCorePhysicalPlanarPolygon.IPoint;
  x: number;
  y: number;
  sign: number;
}
