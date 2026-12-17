// Ported from IHMC Robotics, Euclid (Apache-2.0): ConvexPolygon2D.scale.
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** Move each vertex to `about + factor (vertex - about)`, keeping the order. */
export function scalePlanarPolygon(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  about: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  factor: number,
): AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  return polygon.map(
    (
      p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ): AutoMovieCorePhysicalPlanarPolygon.IPoint => ({
      x: about.x + factor * (p.x - about.x),
      y: about.y + factor * (p.y - about.y),
    }),
  );
}
