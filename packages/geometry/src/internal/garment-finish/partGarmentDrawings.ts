import { hypotBinary64 } from "../binary64/binary64Operations";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { weldDistance } from "../mesh-topology/weldDistance";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IGarmentDrawing } from "./IGarmentDrawing";

/**
 * Keep bent cloths on the side of each other on which their solved cloths lie.
 *
 * Bending moves two cloths by different ways, and more than the gap between them where their
 * faces are large. The flat faces of solved cloths do not cross. So a point and a face
 * that lie near each other there state the side and the distance: along the way between
 * them, bending may bring them no nearer than half of both thicknesses, or than they were.
 * A pair that is too near moves its bent points alone, each by its share. The solved points
 * stay. Unbent cloths meet every such demand at once, and to part a pair is to go the shortest way to
 * its demand. So each step brings the moves nearer to those of unbent cloths, by no less than a share of
 * what the pair lacked, and the rounds end at a common answer (or at the best iterate within the
 * deterministic pass budget).
 *
 * @param cloths The cloths, each with the metres of its thickness.
 * @param tolerance Metres by which a pair may stay too near, beside the rounding of the moves.
 * @returns A function that moves the bent points of the placed cloths in place.
 */
export function partGarmentDrawings(
  cloths: readonly (Pick<IGarmentDrawing, "surface" | "solved"> & { readonly thickness: number })[],
  tolerance: number,
): (
  placed: readonly { readonly flat: Float64Array; readonly bent: Float64Array }[],
) => void {
  const starts: number[] = [];
  let count: number = 0;
  for (const { surface } of cloths) {
    starts.push(count);
    count += surface.count;
  }
  const faces: Uint32Array = Uint32Array.from(
    cloths.flatMap(({ surface: { points, indices } }, i) =>
      indices.map((vertex) => starts[i]! + points[vertex]!),
    ),
  );
  /** Half of the cloth at each point, cloth index, and whether bending moves it. */
  const halves: Float64Array = new Float64Array(count);
  const free: Uint8Array = new Uint8Array(count);
  const clothOf: Int32Array = new Int32Array(count);
  for (const [i, { surface, solved, thickness }] of cloths.entries()) {
    halves.fill(thickness / 2, starts[i]!, starts[i]! + surface.count);
    free.fill(1, starts[i]! + solved, starts[i]! + surface.count);
    clothOf.fill(i, starts[i]!, starts[i]! + surface.count);
  }
  const incident: Set<number>[] = Array.from(
    { length: count },
    () => new Set(),
  );
  for (let i: number = 0; i < faces.length; i += 3) {
    const a: number = faces[i]!;
    const b: number = faces[i + 1]!;
    const c: number = faces[i + 2]!;
    incident[a]!.add(b).add(c);
    incident[b]!.add(a).add(c);
    incident[c]!.add(a).add(b);
  }
  const weights: Float64Array = new Float64Array(3);
  let stack: Int32Array = new Int32Array(64);

  function ensureStack(need: number): void {
    if (need <= stack.length) return;
    let nextLen: number = stack.length * 2;
    while (nextLen < need) nextLen *= 2;
    const next: Int32Array = new Int32Array(nextLen);
    next.set(stack);
    stack = next;
  }

  return (placed) => {
    if (count === 0 || faces.length === 0) return;
    const flat: Float64Array = new Float64Array(3 * count);
    const moved: Float64Array = new Float64Array(3 * count);
    for (const [i, one] of placed.entries()) {
      flat.set(one.flat, 3 * starts[i]!);
      for (let k: number = 0; k < one.flat.length; ++k)
        moved[3 * starts[i]! + k] = one.bent[k]! - one.flat[k]!;
    }
    // How far bending moves each point, and the farthest of all.
    const ways: Float64Array = new Float64Array(count);
    let farthest: number = 0;
    let thickest: number = 0;
    for (let v: number = 0; v < count; ++v) {
      ways[v] =
        hypotBinary64(moved[3 * v]!, moved[3 * v + 1]!, moved[3 * v + 2]!);
      if (ways[v]! > farthest) farthest = ways[v]!;
      if (halves[v]! > thickest) thickest = halves[v]!;
    }
    if (!farthest) return;

    // Per-vertex expanded AABB BVH avoids cubic spatial-hash blowup when farthest >> edge.
    const vertBounds: Float64Array = new Float64Array(6 * count);
    for (let v: number = 0; v < count; ++v) {
      const rv: number = halves[v]! + ways[v]!;
      const vx: number = flat[3 * v]!;
      const vy: number = flat[3 * v + 1]!;
      const vz: number = flat[3 * v + 2]!;
      const o: number = 6 * v;
      vertBounds[o] = vx - rv;
      vertBounds[o + 1] = vy - rv;
      vertBounds[o + 2] = vz - rv;
      vertBounds[o + 3] = vx + rv;
      vertBounds[o + 4] = vy + rv;
      vertBounds[o + 5] = vz + rv;
    }
    const bvh = buildFastWindingBvh(count, vertBounds);
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
      const bo: number = 6 * i;
      const c: number = bvh.count[i]!;
      if (c > 0) {
        let minX: number = Infinity;
        let minY: number = Infinity;
        let minZ: number = Infinity;
        let maxX: number = -Infinity;
        let maxY: number = -Infinity;
        let maxZ: number = -Infinity;
        const s: number = bvh.start[i]!;
        for (let k: number = s; k < s + c; ++k) {
          const o: number = 6 * bvh.order[k]!;
          if (vertBounds[o]! < minX) minX = vertBounds[o]!;
          if (vertBounds[o + 1]! < minY) minY = vertBounds[o + 1]!;
          if (vertBounds[o + 2]! < minZ) minZ = vertBounds[o + 2]!;
          if (vertBounds[o + 3]! > maxX) maxX = vertBounds[o + 3]!;
          if (vertBounds[o + 4]! > maxY) maxY = vertBounds[o + 4]!;
          if (vertBounds[o + 5]! > maxZ) maxZ = vertBounds[o + 5]!;
        }
        nodeBounds[bo] = minX;
        nodeBounds[bo + 1] = minY;
        nodeBounds[bo + 2] = minZ;
        nodeBounds[bo + 3] = maxX;
        nodeBounds[bo + 4] = maxY;
        nodeBounds[bo + 5] = maxZ;
      } else {
        const lb: number = 6 * bvh.left[i]!;
        const rb: number = 6 * bvh.right[i]!;
        nodeBounds[bo] = Math.min(nodeBounds[lb]!, nodeBounds[rb]!);
        nodeBounds[bo + 1] = Math.min(nodeBounds[lb + 1]!, nodeBounds[rb + 1]!);
        nodeBounds[bo + 2] = Math.min(nodeBounds[lb + 2]!, nodeBounds[rb + 2]!);
        nodeBounds[bo + 3] = Math.max(nodeBounds[lb + 3]!, nodeBounds[rb + 3]!);
        nodeBounds[bo + 4] = Math.max(nodeBounds[lb + 4]!, nodeBounds[rb + 4]!);
        nodeBounds[bo + 5] = Math.max(nodeBounds[lb + 5]!, nodeBounds[rb + 5]!);
      }
    }

    // Each pair: its point, its face, the shares of the corners, the way between them, and
    // the least that the moves must leave along it.
    const pairs: number[] = [];
    const terms: number[] = [];
    for (let i: number = 0; i < faces.length; i += 3) {
      const a: number = faces[i]!;
      const b: number = faces[i + 1]!;
      const c: number = faces[i + 2]!;
      const ax: number = flat[3 * a]!;
      const ay: number = flat[3 * a + 1]!;
      const az: number = flat[3 * a + 2]!;
      const bx: number = flat[3 * b]!;
      const by: number = flat[3 * b + 1]!;
      const bz: number = flat[3 * b + 2]!;
      const cx: number = flat[3 * c]!;
      const cy: number = flat[3 * c + 1]!;
      const cz: number = flat[3 * c + 2]!;
      const way: number = Math.max(ways[a]!, ways[b]!, ways[c]!);
      const triExpand: number = halves[a]! + way;
      const minX: number = Math.min(ax, bx, cx);
      const minY: number = Math.min(ay, by, cy);
      const minZ: number = Math.min(az, bz, cz);
      const maxX: number = Math.max(ax, bx, cx);
      const maxY: number = Math.max(ay, by, cy);
      const maxZ: number = Math.max(az, bz, cz);
      const qMinX: number = minX - triExpand;
      const qMinY: number = minY - triExpand;
      const qMinZ: number = minZ - triExpand;
      const qMaxX: number = maxX + triExpand;
      const qMaxY: number = maxY + triExpand;
      const qMaxZ: number = maxZ + triExpand;

      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        const bo: number = 6 * node;
        if (
          nodeBounds[bo + 3]! < qMinX ||
          nodeBounds[bo]! > qMaxX ||
          nodeBounds[bo + 4]! < qMinY ||
          nodeBounds[bo + 1]! > qMaxY ||
          nodeBounds[bo + 5]! < qMinZ ||
          nodeBounds[bo + 2]! > qMaxZ
        ) {
          continue;
        }
        const leafCount: number = bvh.count[node]!;
        if (leafCount > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + leafCount; ++k) {
            const v: number = bvh.order[k]!;
            if (v === a || v === b || v === c) continue;
            const px: number = flat[3 * v]!;
            const py: number = flat[3 * v + 1]!;
            const pz: number = flat[3 * v + 2]!;
            const near: number = halves[a]! + halves[v]!;
            const far: number = near + way + ways[v]!;
            if (
              px < minX - far ||
              px > maxX + far ||
              py < minY - far ||
              py > maxY + far ||
              pz < minZ - far ||
              pz > maxZ + far
            ) {
              continue;
            }
            const squared: number = closestPointOnTriangle(
              px,
              py,
              pz,
              ax,
              ay,
              az,
              bx,
              by,
              bz,
              cx,
              cy,
              cz,
              weights,
            );
            if (squared >= far * far || !squared) continue;
            const distance: number = Math.sqrt(squared);
            const u: number = weights[0]!;
            const w: number = weights[1]!;
            const t: number = weights[2]!;
            // Skip same-cloth edge-incident neighbors whose flat separation is already at or below thickness.
            if (
              clothOf[v] === clothOf[a] &&
              distance <= near &&
              (incident[v]!.has(a) ||
                incident[v]!.has(b) ||
                incident[v]!.has(c)) &&
              (u === 0 || w === 0 || t === 0)
            ) {
              continue;
            }
            if (
              !free[v] &&
              !(u && free[a]) &&
              !(w && free[b]) &&
              !(t && free[c])
            ) {
              continue;
            }
            pairs.push(v, a, b, c);
            terms.push(
              u,
              w,
              t,
              (px - u * ax - w * bx - t * cx) / distance,
              (py - u * ay - w * by - t * cy) / distance,
              (pz - u * az - w * bz - t * cz) / distance,
              Math.min(distance, near) - distance,
            );
          }
        } else {
          ensureStack(sp + 2);
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
    }

    const enough: number = Math.max(
      tolerance,
      weldDistance(farthest + thickest),
    );
    const maxRounds: number = Math.max(
      MIN_ROUNDS,
      Math.min(MAX_ROUNDS, pairs.length),
    );
    let bestMost: number = Infinity;
    let bestMoved: Float64Array | null = null;
    for (
      let round: number = 0, most: number = Infinity;
      most > enough && round < maxRounds;
      ++round
    ) {
      most = 0;
      for (let i: number = 0, k: number = 0; i < pairs.length; i += 4, k += 7) {
        const v: number = pairs[i]!;
        const a: number = pairs[i + 1]!;
        const b: number = pairs[i + 2]!;
        const c: number = pairs[i + 3]!;
        const u: number = terms[k]!;
        const w: number = terms[k + 1]!;
        const t: number = terms[k + 2]!;
        let lack: number = terms[k + 6]!;
        for (let axis: number = 0; axis < 3; ++axis)
          lack -=
            terms[k + 3 + axis]! *
            (moved[3 * v + axis]! -
              u * moved[3 * a + axis]! -
              w * moved[3 * b + axis]! -
              t * moved[3 * c + axis]!);
        if (lack <= 0) continue;
        if (lack > most) most = lack;
        const fv: number = free[v]!;
        const fa: number = u * free[a]!;
        const fb: number = w * free[b]!;
        const fc: number = t * free[c]!;
        const push: number = lack / (fv + fa * u + fb * w + fc * t);
        for (let axis: number = 0; axis < 3; ++axis) {
          const step: number = push * terms[k + 3 + axis]!;
          moved[3 * v + axis]! += fv * step;
          moved[3 * a + axis]! -= fa * step;
          moved[3 * b + axis]! -= fb * step;
          moved[3 * c + axis]! -= fc * step;
        }
      }
      if (round >= 32 && most < bestMost) {
        bestMost = most;
        if (bestMoved === null) bestMoved = new Float64Array(moved.length);
        bestMoved.set(moved);
      }
      if (
        round === maxRounds - 1 &&
        most > enough &&
        bestMoved !== null &&
        bestMost < most
      ) {
        moved.set(bestMoved);
      }
    }
    for (const [i, one] of placed.entries())
      for (let k: number = 0; k < one.bent.length; ++k)
        one.bent[k] = one.flat[k]! + moved[3 * starts[i]! + k]!;
  };
}
const MIN_ROUNDS: number = 64;

const MAX_ROUNDS: number = 2048;
