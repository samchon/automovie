import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftSolid } from "./ILoftSolid";
import { createFoldScratch } from "./createFoldScratch";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Cosines of the angles, seen from the middle of the ball, under which two places
 * of the skin count as one. The first holds for the first step alone, where a
 * skin that is only a little hollow counts as flat: 32 and 20 degrees.
 */
const APART = {
  flat: cosBinary64(32 * DEG2RAD),
  same: cosBinary64(20 * DEG2RAD),
} as const;
const STEPS: number = 30;
const FOLD_GATHER_STEPS: number = 128;

/**
 * Radius of the largest ball outside of a solid that touches its skin at one
 * vertex and enters it nowhere, up to a limit. In a fold it is half the width of
 * the fold, or the radius of its bottom. On a flat or raised skin it is the limit.
 *
 * The ball starts at the limit. While it holds a place of the skin, it shrinks
 * until it touches that place.
 *
 * Nearest-triangle witness and geometric rejection (`ahead`, `next`, `cosine`)
 * run before signing; `windLoftSolid` is evaluated only when no hit occurred
 * inside the root AABB or when the sign changes the `radius - rise` comparison.
 *
 * @reference [The 3D medial axis transform of point clouds](https://github.com/tudelft3d/masbcpp): the shrinking ball and the angles that keep it from the noise of the skin
 */
export function measureLoftFold(
  solid: ILoftSolid,
  vertex: number,
  limit: number,
  hintSlot?: Int32Array,
  step0?: { readonly nearest: number; readonly best: number; readonly s1: number; readonly s2: number },
  scratch: ReturnType<typeof createFoldScratch> = createFoldScratch(),
): number {
  const { positions, normals, triangles, rise, bounds } = solid;
  const o: number = 3 * vertex;
  const px: number = positions[o]!;
  const py: number = positions[o + 1]!;
  const pz: number = positions[o + 2]!;
  const nx: number = normals[o]!;
  const ny: number = normals[o + 1]!;
  const nz: number = normals[o + 2]!;
  // Reuse the fixed exterior point and query shell across vertices of the same solid
  // to avoid per-vertex object allocation while keeping bit-identical distances and winding.
  let middle: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
  let middleClear: number;
  let middleClear2: number;
  let query: Pick<ILoftSolid, "positions" | "triangles"> & {
    readonly solid: ILoftSolid;
    readonly root: number;
    readonly middle: { readonly x: number; readonly y: number; readonly z: number; readonly turns: number };
    readonly middleClear: number;
    hint?: number;
  };
  if (scratch.solid === solid && scratch.query !== undefined && scratch.middle !== undefined) {
    middle = scratch.middle;
    middleClear = scratch.middleClear!;
    middleClear2 = scratch.middleClear2!;
    query = scratch.query;
  } else {
    const standoff: number = 1 + 0.13 * (bounds[3]! - bounds[0]! + 1);
    middle = {
      x: bounds[3]! + standoff,
      y: bounds[1]! + 0.37 * (bounds[4]! - bounds[1]! + 1),
      z: bounds[2]! + 0.29 * (bounds[5]! - bounds[2]! + 1),
      turns: 0,
    };
    middleClear = standoff * (1 - 1e-12);
    middleClear2 = middleClear * middleClear;
    query = {
      solid,
      positions,
      triangles,
      root: 0,
      middle,
      middleClear,
    };
    scratch.solid = solid;
    scratch.middle = middle;
    scratch.middleClear = middleClear;
    scratch.middleClear2 = middleClear2;
    scratch.query = query;
  }
  query.hint =
    hintSlot !== undefined && hintSlot[0]! >= 0 ? hintSlot[0]! : undefined;
  let hasLeafQuery: boolean = false;
  let leafQuery = scratch.leafQuery;
  const { hitScratch: foldHitScratch, gatherStack: foldGatherStack, gatherKept: foldGatherKept } =
    scratch;
  let radius: number = limit;
  for (let step = 0; step < STEPS; ++step) {
    const cx: number = px + radius * nx;
    const cy: number = py + radius * ny;
    const cz: number = pz + radius * nz;
    let nearest: number;
    let best: number;
    let s1: number;
    let s2: number;
    if (step === 0 && step0 !== undefined) {
      nearest = step0.nearest;
      best = step0.best;
      s1 = step0.s1;
      s2 = step0.s2;
    } else {
      if (step === 1 && !hasLeafQuery) {
        const nScale: number = Math.max(
          1,
          Math.sqrt(nx * nx + ny * ny + nz * nz),
        );
        const foldReach: number = (radius * nScale + rise) * (1 + 1e-9);
        const shrunkLeaves: Int32Array | undefined = gatherSphereLeaves(
          solid,
          cx,
          cy,
          cz,
          foldReach,
          foldGatherStack,
          foldGatherKept,
        );
        if (shrunkLeaves !== undefined) {
          let lm = scratch.leafMiddle;
          if (lm === undefined) {
            lm = { x: cx, y: cy, z: cz, turns: 0 };
            scratch.leafMiddle = lm;
          } else {
            lm.x = cx;
            lm.y = cy;
            lm.z = cz;
          }
          if (leafQuery === undefined) {
            leafQuery = {
              solid,
              root: 0,
              middle: lm,
              leaves: shrunkLeaves,
              reach: foldReach,
              hint: query.hint,
            };
            scratch.leafQuery = leafQuery;
          } else {
            leafQuery.solid = solid;
            leafQuery.leaves = shrunkLeaves;
            leafQuery.reach = foldReach;
            leafQuery.hint = query.hint;
          }
          hasLeafQuery = true;
        }
      }
      if (hasLeafQuery && leafQuery !== undefined) {
        leafQuery.hint = query.hint;
      }
      nearest =
        nearestLoftTriangle(
          hasLeafQuery ? leafQuery! : query,
          cx,
          cy,
          cz,
          radius,
          foldHitScratch,
          query,
          scratch.nearest,
        );
      best = foldHitScratch[0]!;
      s1 = foldHitScratch[1]!;
      s2 = foldHitScratch[2]!;
    }
    if (nearest === -2) break;
    let knownTurns: number | undefined;
    if (nearest < 0) {
      const mx: number = middle.x - cx;
      const my: number = middle.y - cy;
      const mz: number = middle.z - cz;
      const d2: number = mx * mx + my * my + mz * mz;
      const rSum: number = best > 0 && best < Infinity ? middleClear + Math.sqrt(best) : 0;
      const rSum2: number = rSum * rSum;
      const sameBall: boolean =
        d2 < best * (1 - 1e-12) ||
        (middleClear2 < Infinity && d2 < middleClear2 * (1 - 1e-12)) ||
        (rSum > 0 && rSum2 < Infinity && d2 < rSum2 * (1 - 1e-11));
      const turns: number = sameBall
        ? middle.turns
        : windLoftSolid(query, cx, cy, cz);
      if (turns <= 0) break;
      knownTurns = turns;
      nearest =
        nearestLoftTriangle(query, cx, cy, cz, Infinity, foldHitScratch, query, scratch.nearest);
      if (nearest < 0) break;
      best = foldHitScratch[0]!;
      s1 = foldHitScratch[1]!;
      s2 = foldHitScratch[2]!;
    }
    query.hint = nearest;
    if (step === 0 && hintSlot !== undefined) hintSlot[0] = nearest;
    const w0: number = 1 - s1 - s2;
    const v0: number = triangles[3 * nearest]!;
    const v1: number = triangles[3 * nearest + 1]!;
    const v2: number = triangles[3 * nearest + 2]!;
    const p0: number = 3 * v0;
    const p1: number = 3 * v1;
    const p2: number = 3 * v2;
    const x0: number = positions[p0]!;
    const y0: number = positions[p0 + 1]!;
    const z0: number = positions[p0 + 2]!;
    const x1: number = positions[p1]!;
    const y1: number = positions[p1 + 1]!;
    const z1: number = positions[p1 + 2]!;
    const x2: number = positions[p2]!;
    const y2: number = positions[p2 + 1]!;
    const z2: number = positions[p2 + 2]!;
    const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
    const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
    const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
    const wx: number = fx - px;
    const wy: number = fy - py;
    const wz: number = fz - pz;
    const square: number = wx * wx + wy * wy + wz * wz;
    const ahead: number = wx * nx + wy * ny + wz * nz;
    if (ahead <= 0) break;
    const next: number = square / (2 * ahead);
    if (next >= radius) break;
    // Both places lie on the ball, so their way is a chord of it.
    const cosine: number = 1 - square / (2 * next * next);
    if (cosine > (step ? APART.same : APART.flat)) break;

    const n0x: number = normals[p0]!;
    const n0y: number = normals[p0 + 1]!;
    const n0z: number = normals[p0 + 2]!;
    const n1x: number = normals[p1]!;
    const n1y: number = normals[p1 + 1]!;
    const n1z: number = normals[p1 + 2]!;
    const n2x: number = normals[p2]!;
    const n2y: number = normals[p2 + 1]!;
    const n2z: number = normals[p2 + 2]!;
    const wn0x: number = w0 * n0x;
    const wn0y: number = w0 * n0y;
    const wn0z: number = w0 * n0z;
    const wn1x: number = s1 * n1x;
    const wn1y: number = s1 * n1y;
    const wn1z: number = s1 * n1z;
    const wn2x: number = s2 * n2x;
    const wn2y: number = s2 * n2y;
    const wn2z: number = s2 * n2z;
    const fnx: number = wn0x + wn1x + wn2x;
    const fny: number = wn0y + wn1y + wn2y;
    const fnz: number = wn0z + wn1z + wn2z;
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
    const localRise: number = (heights - fnx * fx - fny * fy - fnz * fz) / 2;
    const away: number = Math.sqrt(best);
    const threshold: number = radius - rise;
    const outDistance: number = away - localRise;
    const inDistance: number = -away - localRise;
    // The curved skin stands off its triangles by the rise at most.
    if (knownTurns !== undefined) {
      if ((knownTurns > 0 ? inDistance : outDistance) >= threshold) break;
    } else if (inDistance >= threshold) {
      break;
    } else if (outDistance >= threshold) {
      // Only sign-ambiguous hits require winding evaluation.
      const mx: number = middle.x - cx;
      const my: number = middle.y - cy;
      const mz: number = middle.z - cz;
      const d2: number = mx * mx + my * my + mz * mz;
      const rSum: number = middleClear + away;
      const rSum2: number = rSum * rSum;
      const sameBall: boolean =
        d2 < best * (1 - 1e-12) ||
        (middleClear2 < Infinity && d2 < middleClear2 * (1 - 1e-12)) ||
        (rSum2 < Infinity && d2 < rSum2 * (1 - 1e-11));
      const turns: number = sameBall
        ? middle.turns
        : windLoftSolid(query, cx, cy, cz);
      if ((turns > 0 ? inDistance : outDistance) >= threshold) break;
    }
    radius = next;
  }
  return radius;
}

function gatherSphereLeaves(
  solid: ILoftSolid,
  cx: number,
  cy: number,
  cz: number,
  reach: number,
  foldGatherStack: Int32Array,
  foldGatherKept: Int32Array,
): Int32Array | undefined {
  const { bounds, nodes } = solid;
  const reach2: number = reach * reach;
  let stackTop: number = 1;
  foldGatherStack[0] = 0;
  let kept: number = 0;
  let steps: number = 0;
  while (stackTop > 0) {
    if (++steps > FOLD_GATHER_STEPS) return undefined;
    const node: number = foldGatherStack[--stackTop]!;
    const k: number = 6 * node;
    const lx: number = bounds[k]!;
    const hx: number = bounds[k + 3]!;
    const dx: number = cx < lx ? lx - cx : cx > hx ? cx - hx : 0;
    const ly: number = bounds[k + 1]!;
    const hy: number = bounds[k + 4]!;
    const dy: number = cy < ly ? ly - cy : cy > hy ? cy - hy : 0;
    const lz: number = bounds[k + 2]!;
    const hz: number = bounds[k + 5]!;
    const dz: number = cz < lz ? lz - cz : cz > hz ? cz - hz : 0;
    if (dx * dx + dy * dy + dz * dz >= reach2) continue;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second < 0) {
      if (kept === foldGatherKept.length) return undefined;
      foldGatherKept[kept++] = node;
    } else {
      foldGatherStack[stackTop++] = second;
      foldGatherStack[stackTop++] = first;
    }
  }
  return foldGatherKept.subarray(0, kept);
}
