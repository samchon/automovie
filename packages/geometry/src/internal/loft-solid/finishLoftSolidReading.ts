import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { projectLoftTriangleExact } from "./projectLoftTriangleExact";
import { windLoftSolid } from "./windLoftSolid";

const retryHitScratch: Float64Array = new Float64Array(3);

/**
 * Finish a `readLoftSolid` reading given an already-evaluated nearest-triangle
 * witness `(nearest, best, s1, s2)`, handling winding, inside no-hit retry,
 * and tangent-plane curvature lift identically to `readLoftSolid`.
 */
export function finishLoftSolidReading(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach" | "hint">,
  x: number,
  y: number,
  z: number,
  nearestInput: number,
  bestInput: number,
  s1Input: number,
  s2Input: number,
  knownTurns?: number,
  windingOut?: Float64Array,
  skipDeepInside: boolean = false,
): ILoftSolidReading | null {
  if (nearestInput === -2) return null;
  // With no hit and no inside retry, only a caller collecting winding
  // evidence can use the winding of this point.
  if (nearestInput < 0 && skipDeepInside && windingOut === undefined) return null;
  const { solid, middle } = part;
  let nearest: number = nearestInput;
  let best: number = bestInput;
  let s1: number = s1Input;
  let s2: number = s2Input;
  // No passage lies between the point and a middle closer than every triangle.
  // Inside/no-hit retries carry the already-evaluated winding at this exact (x, y, z).
  let turns: number;
  if (knownTurns !== undefined) {
    turns = knownTurns;
  } else if (middle !== undefined) {
    const mx: number = middle.x - x;
    const my: number = middle.y - y;
    const mz: number = middle.z - z;
    turns =
      mx * mx + my * my + mz * mz < best * (1 - 1e-12)
        ? middle.turns
        : windLoftSolid(part, x, y, z);
  } else {
    turns = windLoftSolid(part, x, y, z);
  }
  if (windingOut !== undefined && knownTurns === undefined) {
    windingOut[0] = turns;
    if (windingOut.length > 1) windingOut[1] = nearest;
  }
  if (nearest < 0) {
    const inside: boolean = turns > 0;
    if (!inside || skipDeepInside) return null;
    nearest =
      nearestLoftTriangle({ solid, root: 0, middle }, x, y, z, Infinity, retryHitScratch);
    if (nearest < 0) return null;
    best = retryHitScratch[0]!;
    s1 = retryHitScratch[1]!;
    s2 = retryHitScratch[2]!;
  }
  const { positions, normals, triangles } = solid;
  const v0: number = triangles[3 * nearest]!;
  const v1: number = triangles[3 * nearest + 1]!;
  const v2: number = triangles[3 * nearest + 2]!;
  const w0: number = 1 - s1 - s2;
  const p0: number = 3 * v0;
  const p1: number = 3 * v1;
  const p2: number = 3 * v2;
  const n0x: number = normals[p0]!;
  const n0y: number = normals[p0 + 1]!;
  const n0z: number = normals[p0 + 2]!;
  const n1x: number = normals[p1]!;
  const n1y: number = normals[p1 + 1]!;
  const n1z: number = normals[p1 + 2]!;
  const n2x: number = normals[p2]!;
  const n2y: number = normals[p2 + 1]!;
  const n2z: number = normals[p2 + 2]!;
  const x0: number = positions[p0]!;
  const y0: number = positions[p0 + 1]!;
  const z0: number = positions[p0 + 2]!;
  const x1: number = positions[p1]!;
  const y1: number = positions[p1 + 1]!;
  const z1: number = positions[p1 + 2]!;
  const x2: number = positions[p2]!;
  const y2: number = positions[p2 + 1]!;
  const z2: number = positions[p2 + 2]!;
  const nx: number = w0 * n0x + s1 * n1x + s2 * n2x;
  const ny: number = w0 * n0y + s1 * n1y + s2 * n2y;
  const nz: number = w0 * n0z + s1 * n1z + s2 * n2z;
  const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
  const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
  const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
  let heights: number = 0;
  heights += w0 * n0x * x0;
  heights += w0 * n0y * y0;
  heights += w0 * n0z * z0;
  heights += s1 * n1x * x1;
  heights += s1 * n1y * y1;
  heights += s1 * n1z * z1;
  heights += s2 * n2x * x2;
  heights += s2 * n2y * y2;
  heights += s2 * n2z * z2;
  // Half the mean depth under the corners' tangent planes is how far the curved
  // surface rises over the flat triangle.
  const rise: number = (heights - nx * fx - ny * fy - nz * fz) / 2;
  // A representable length may have an unrepresentable square. The
  // rounded witness can be farther from the face than that entire length.
  const away: number = best < MINIMUM_NORMAL_BINARY64 || best === Infinity
    ? projectLoftTriangleExact(solid, nearest, x, y, z, undefined, true)
    : Math.sqrt(best);
  return {
    distance: (turns > 0 ? -away : away) - rise,
    normal: [nx, ny, nz],
    vertices: [v0, v1, v2],
    shares: [w0, s1, s2],
  };
}
