import { hypotBinary64 } from "../binary64/binary64Operations";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { upperSum } from "../shape-separation/upperSum";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { limitGarmentBends } from "./limitGarmentBends";
import { prepareGarmentWitness } from "./prepareGarmentWitness";

/**
 * Keep bent cloths on the side of each other on which their solved cloths lie.
 *
 * Bending moves two cloths by different ways, and more than the gap between them where their
 * faces are large. The flat faces of solved cloths do not cross. So a point and a face
 * that lie near each other there state the side and the distance: along the way between
 * them, bending may bring them no nearer than half of both thicknesses, or than they were.
 * A pair that is too near moves its bent points alone, each by its share. The solved points
 * stay. The unbent cloth is feasible. After projection sweeps any remaining
 * violation contracts just the connected free points toward their solved places.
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
  const normal = new Float64Array(3);
  const measure = prepareGarmentWitness(weights, normal);
  const flat = new Float64Array(3 * count);
  const moved = new Float64Array(3 * count);
  const reach = new Float64Array(count);
  const radii = new Float64Array(count);
  const pairs: number[] = [];
  const terms: number[] = [];
  const candidates: number[] = [];
  let tree: ReturnType<typeof buildFastWindingBvh> | undefined;
  let bounds: Float64Array | undefined;
  let boxes: Float64Array | undefined;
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
    for (const [i, one] of placed.entries()) {
      flat.set(one.flat, 3 * starts[i]!);
      for (let k: number = 0; k < one.flat.length; ++k)
        moved[3 * starts[i]! + k] = one.bent[k]! - one.flat[k]!;
    }
    // How far bending moves each point, and the farthest of all.
    let farthest: number = 0;
    for (let v: number = 0; v < count; ++v) {
      const way: number = hypotBinary64(moved[3 * v]!, moved[3 * v + 1]!, moved[3 * v + 2]!);
      reach[v] = way;
      // Include rounding of the norm and a possible contraction to the same ball.
      const margin = way === 0 ? 0 : 8 * (Number.EPSILON * way + Number.MIN_VALUE);
      radii[v] = upperSum(halves[v]!, upperSum(way, margin));
      if (way > farthest) farthest = way;
    }
    if (!farthest) return;

    // Per-vertex expanded AABB BVH avoids cubic spatial-hash blowup when farthest >> edge.
    const vertBounds: Float64Array = boxes ??= new Float64Array(6 * count);
    for (let v: number = 0; v < count; ++v) {
      const rv: number = radii[v]!;
      const vx: number = flat[3 * v]!;
      const vy: number = flat[3 * v + 1]!;
      const vz: number = flat[3 * v + 2]!;
      const o: number = 6 * v;
      vertBounds[o] = -upperSum(-vx, rv);
      vertBounds[o + 1] = -upperSum(-vy, rv);
      vertBounds[o + 2] = -upperSum(-vz, rv);
      vertBounds[o + 3] = upperSum(vx, rv);
      vertBounds[o + 4] = upperSum(vy, rv);
      vertBounds[o + 5] = upperSum(vz, rv);
    }
    const bvh = tree ??= buildFastWindingBvh(count, vertBounds);
    const nodeBounds: Float64Array = bounds ??= new Float64Array(6 * bvh.nodeCount);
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
    pairs.length = 0;
    terms.length = 0;
    for (let i: number = 0; i < faces.length; i += 3) {
      candidates.length = 0;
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
      const triExpand: number = Math.max(radii[a]!, radii[b]!, radii[c]!);
      const minX: number = Math.min(ax, bx, cx);
      const minY: number = Math.min(ay, by, cy);
      const minZ: number = Math.min(az, bz, cz);
      const maxX: number = Math.max(ax, bx, cx);
      const maxY: number = Math.max(ay, by, cy);
      const maxZ: number = Math.max(az, bz, cz);
      const qMinX: number = -upperSum(-minX, triExpand);
      const qMinY: number = -upperSum(-minY, triExpand);
      const qMinZ: number = -upperSum(-minZ, triExpand);
      const qMaxX: number = upperSum(maxX, triExpand);
      const qMaxY: number = upperSum(maxY, triExpand);
      const qMaxZ: number = upperSum(maxZ, triExpand);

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
            if (!free[v] && !free[a] && !free[b] && !free[c]) continue;
            const offset: number = 6 * v;
            if (
              vertBounds[offset + 3]! < qMinX || vertBounds[offset]! > qMaxX ||
              vertBounds[offset + 4]! < qMinY || vertBounds[offset + 1]! > qMaxY ||
              vertBounds[offset + 5]! < qMinZ || vertBounds[offset + 2]! > qMaxZ
            ) {
              continue;
            }
            candidates.push(v);
          }
        } else {
          ensureStack(sp + 2);
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
      // The first pose chooses the tree partition. Apply corrections in
      // source order so a refit and a fresh partition give the same sweep.
      candidates.sort((x, y) => x - y);
      for (const v of candidates) {
        const near: number = halves[a]! + halves[v]!;
        const far: number = upperSum(triExpand, radii[v]!);
        const adjacent = clothOf[v] === clothOf[a] &&
          (incident[v]!.has(a) || incident[v]!.has(b) || incident[v]!.has(c));
        const distance = measure(flat, 3 * v, 3 * a, 3 * b, 3 * c, near, far, adjacent);
        if (distance === 0) continue;
        const u = weights[0]!, w = weights[1]!, t = weights[2]!;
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
          normal[0]!,
          normal[1]!,
          normal[2]!,
          Math.min(distance, near) - distance,
        );
      }
    }

    if (!pairs.length) return;
    limitGarmentBends(moved, free, reach, pairs, terms, farthest, tolerance);
    for (const [i, one] of placed.entries())
      for (let k = 3 * cloths[i]!.solved; k < one.bent.length; ++k)
        one.bent[k] = one.flat[k]! + moved[3 * starts[i]! + k]!;
  };
}
