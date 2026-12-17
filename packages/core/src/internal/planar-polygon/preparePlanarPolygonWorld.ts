import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";

/** Bind a floor frame for a frame point's world x and z, the local inverse. */
export function preparePlanarPolygonWorld(
  frame: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): (
  point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysicalPlanarPolygon.IWorldResult {
  const ox: number = frame.origin.x;
  const oz: number = frame.origin.z;
  const fx: number = frame.forward.x;
  const fz: number = frame.forward.z;
  return (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysicalPlanarPolygon.IWorldResult => ({
    x: ox + point.x * fx + point.y * fz,
    z: oz + point.x * fz - point.y * fx,
  });
}
