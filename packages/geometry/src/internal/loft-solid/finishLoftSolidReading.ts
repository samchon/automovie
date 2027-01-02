import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { boundLoftSolid } from "./boundLoftSolid";
import type { createNearestScratch } from "./createNearestScratch";
import { crossLoftSolid } from "./crossLoftSolid";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { projectLoftTriangleExact } from "./projectLoftTriangleExact";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Finish a `readLoftSolid` reading given an already-evaluated nearest-triangle
 * witness `(nearest, best, s1, s2)`, handling winding, inside no-hit retry,
 * and tangent-plane curvature lift identically to `readLoftSolid`.
 */
export function finishLoftSolidReading(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "middleClear" | "leaves" | "reach" | "hint">,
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
  scratch?: ReturnType<typeof createNearestScratch>,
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
  // No passage lies between the point and a middle when the union of their
  // open empty balls `B(middle, clear) U B(p, sqrt(best))` covers segment `[middle, p]`.
  // Inside/no-hit retries carry the already-evaluated winding at this exact (x, y, z).
  let turns: number;
  if (knownTurns !== undefined) {
    turns = knownTurns;
  } else if (middle !== undefined) {
    const mx: number = middle.x - x;
    const my: number = middle.y - y;
    const mz: number = middle.z - z;
    const d2: number = mx * mx + my * my + mz * mz;
    let sameBall: boolean = d2 < best * (1 - 1e-12);
    if (!sameBall) {
      const mc: number = part.middleClear ?? 0;
      if (mc > 0) {
        const mc2: number = mc * mc;
        if (mc2 < Infinity && d2 < mc2 * (1 - 1e-12)) {
          sameBall = true;
        } else if (best > 0 && best < Infinity) {
          const rSum: number = mc + Math.sqrt(best);
          const rSum2: number = rSum * rSum;
          if (rSum2 < Infinity && d2 < rSum2 * (1 - 1e-11)) sameBall = true;
        }
      }
    }
    turns = sameBall ? middle.turns : windLoftSolid(part, x, y, z);
  } else if (part.root === 0 && windingOut === undefined && solid.nodes.length > 0) {
    if (boundLoftSolid(solid, 0, x, y, z) > 0) {
      turns = 0;
    } else {
      const bounds: Float64Array = solid.bounds;
      const lx: number = bounds[0]!;
      const ly: number = bounds[1]!;
      const lz: number = bounds[2]!;
      const hx: number = bounds[3]!;
      const hy: number = bounds[4]!;
      const hz: number = bounds[5]!;
      const sx: number = hx - lx;
      const sy: number = hy - ly;
      const sz: number = hz - lz;
      const far: number = Math.max(
        Math.abs(lx), Math.abs(hx),
        Math.abs(ly), Math.abs(hy),
        Math.abs(lz), Math.abs(hz),
      );
      const span: number = Math.max(sx, sy, sz, 16 * Number.EPSILON * far, Number.MIN_VALUE * 64);
      const ox: number = hx + span + 0.13 * (sx + span);
      const oy: number = ly + 0.37 * (sy + span);
      const oz: number = lz + 0.29 * (sz + span);
      if (Math.abs(ox) < Infinity && Math.abs(oy) < Infinity && Math.abs(oz) < Infinity) {
        const crossings: number = crossLoftSolid(solid, 0, ox, oy, oz, x, y, z);
        turns = crossings === 0 ? 0 : -crossings;
      } else {
        turns = windLoftSolid(part, x, y, z);
      }
    }
  } else {
    turns = windLoftSolid(part, x, y, z);
  }
  if (windingOut !== undefined && knownTurns === undefined) {
    windingOut[0] = turns;
    if (windingOut.length > 1) windingOut[1] = nearest;
    if (windingOut.length > 2) {
      windingOut[2] =
        best >= MINIMUM_NORMAL_BINARY64 && best < Infinity
          ? Math.sqrt(best) * (1 - 1e-12)
          : 0;
    }
  }
  if (nearest < 0) {
    const inside: boolean = turns > 0;
    if (!inside || skipDeepInside) return null;
    const retryHit: Float64Array = new Float64Array(3);
    nearest = nearestLoftTriangle(
      { solid, root: 0, middle },
      x,
      y,
      z,
      Infinity,
      retryHit,
      solid,
      scratch,
    );
    if (nearest < 0) return null;
    best = retryHit[0]!;
    s1 = retryHit[1]!;
    s2 = retryHit[2]!;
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
  const wn0x: number = w0 * n0x;
  const wn0y: number = w0 * n0y;
  const wn0z: number = w0 * n0z;
  const wn1x: number = s1 * n1x;
  const wn1y: number = s1 * n1y;
  const wn1z: number = s1 * n1z;
  const wn2x: number = s2 * n2x;
  const wn2y: number = s2 * n2y;
  const wn2z: number = s2 * n2z;
  const nx: number = wn0x + wn1x + wn2x;
  const ny: number = wn0y + wn1y + wn2y;
  const nz: number = wn0z + wn1z + wn2z;
  const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
  const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
  const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
  let heights: number = 0;
  heights += wn0x * x0;
  heights += wn0y * y0;
  heights += wn0z * z0;
  heights += wn1x * x1;
  heights += wn1y * y1;
  heights += wn1z * z1;
  heights += wn2x * x2;
  heights += wn2y * y2;
  heights += wn2z * z2;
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
