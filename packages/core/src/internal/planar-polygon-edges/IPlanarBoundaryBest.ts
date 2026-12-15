import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** The nearest boundary point found so far and its distance, metres. */
export interface IPlanarBoundaryBest {
  nearest: AutoMovieCorePhysicalPlanarPolygon.IPoint;
  distance: number;
}
