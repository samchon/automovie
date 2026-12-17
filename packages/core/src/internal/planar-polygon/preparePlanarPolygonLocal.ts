import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/**
 * Bind a floor frame for a world point's frame coordinates.
 *
 * Left is up × forward, `(forward.z, -forward.x)` in world x and z.
 */
export function preparePlanarPolygonLocal(
  frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): (
  point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint {
  const ox: number = frame.origin.x;
  const oz: number = frame.origin.z;
  const fx: number = frame.forward.x;
  const fz: number = frame.forward.z;
  return (
    point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint => {
    const dx: number = point.x - ox;
    const dz: number = point.z - oz;
    return { x: dx * fx + dz * fz, y: dx * fz - dz * fx };
  };
}
