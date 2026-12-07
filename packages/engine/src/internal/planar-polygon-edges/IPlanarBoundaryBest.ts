import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** The nearest boundary point found so far and its distance, metres. */
export interface IPlanarBoundaryBest {
  nearest: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  distance: number;
}
