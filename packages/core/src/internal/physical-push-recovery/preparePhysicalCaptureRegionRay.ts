import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";

export function preparePhysicalCaptureRegionRay(
  a: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  r: number,
): (
  b: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  v: AutoMovieCorePhysicalPlanarPolygon.IPoint,
) => AutoMovieCorePhysicalPlanarPolygon.IPoint | undefined {
  const r2: number = r * r;
  return (
    b: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    v: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint | undefined => {
    const qa: number = v.x * v.x + v.y * v.y;
    const qb: number = 2 * v.x * (b.x - a.x) + 2 * v.y * (b.y - a.y);
    const qc: number = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 - r2;
    const roots: readonly number[] = quadraticRoots(qa, qb, qc);
    if (roots.length === 0) return undefined;
    const l: number = Math.max(...roots);
    return { x: b.x + l * v.x, y: b.y + l * v.y };
  };
}
