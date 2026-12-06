import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";

export function preparePhysicalCaptureRegionRay(
  a: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  r: number,
): (
  b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  v: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysicalPlanarPolygon.IPoint | undefined {
  const r2: number = r * r;
  return (
    b: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    v: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint | undefined => {
    const qa: number = v.x * v.x + v.y * v.y;
    const qb: number = 2 * v.x * (b.x - a.x) + 2 * v.y * (b.y - a.y);
    const qc: number = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 - r2;
    const discriminant: number = qb * qb - 4 * qa * qc;
    if (discriminant < 0) return undefined;
    const l: number = (-qb + Math.sqrt(discriminant)) / (2 * qa);
    return { x: b.x + l * v.x, y: b.y + l * v.y };
  };
}
