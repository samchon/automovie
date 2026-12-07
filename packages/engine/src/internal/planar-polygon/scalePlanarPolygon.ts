// Ported from IHMC Robotics, Euclid (Apache-2.0): ConvexPolygon2D.scale.
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

/** Move each vertex to `about + factor (vertex - about)`, keeping the order. */
export function scalePlanarPolygon(
  polygon: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  about: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  factor: number,
): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] {
  return polygon.map(
    (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint => ({
      x: about.x + factor * (p.x - about.x),
      y: about.y + factor * (p.y - about.y),
    }),
  );
}
