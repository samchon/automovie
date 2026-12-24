import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IPatchMesh } from "./IPatchMesh";

/** Greatest distance from one patch's own vertices to another's triangles. */
export function measurePatchMove(from: IPatchMesh, to: IPatchMesh): number {
  const weights: Float64Array = new Float64Array(3);
  const { positions: p, triangles } = to;
  let greatest: number = 0;
  for (let v: number = from.fixed; 3 * v < from.positions.length; ++v) {
    let least: number = Infinity;
    for (let t: number = 0; t < triangles.length && least > greatest; t += 3) {
      const [a, b, c]: number[] = [
        3 * triangles[t]!,
        3 * triangles[t + 1]!,
        3 * triangles[t + 2]!,
      ];
      least = Math.min(
        least,
        closestPointOnTriangle(
          from.positions[3 * v]!,
          from.positions[3 * v + 1]!,
          from.positions[3 * v + 2]!,
          p[a!]!,
          p[a! + 1]!,
          p[a! + 2]!,
          p[b!]!,
          p[b! + 1]!,
          p[b! + 2]!,
          p[c!]!,
          p[c! + 1]!,
          p[c! + 2]!,
          weights,
        ),
      );
    }
    greatest = Math.max(greatest, least);
  }
  return Math.sqrt(greatest);
}
