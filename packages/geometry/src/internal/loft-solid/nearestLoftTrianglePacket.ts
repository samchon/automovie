import type { ILoftComposition } from "./ILoftComposition";
import { createPacketScratch } from "./createPacketScratch";
import { compareLoftWitness } from "./compareLoftWitness";
import { loftBoxDistance } from "./loftBoxDistance";
import { loftBoxInReach } from "./loftBoxInReach";
import { createNearestScratch } from "./createNearestScratch";
import { nearestLoftTriangle } from "./nearestLoftTriangle";
import { nearestLoftTriangleByLength } from "./nearestLoftTriangleByLength";
import { needsLoftLength } from "./needsLoftLength";
import { projectLoftTriangle } from "./projectLoftTriangle";
import { refineLoftBoxDistance } from "./refineLoftBoxDistance";
import { searchLoftSubtree } from "./searchLoftSubtree";

// One bit per query in a JavaScript bitwise operation.
const LANES: number = 32;

/**
 * Traverse the hierarchy once for queries that follow the same branches.
 *
 * Each lane visits its nearer child first. Defer its farther child with
 * the computed lower bound and test it against the improved witness.
 * A lane that diverges continues from that child with its own distance,
 * strict limit and lowest-index tie rule.
 */
export function nearestLoftTrianglePacket(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "leaves" | "reach" | "hint">,
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  zs: ArrayLike<number>,
  limits: ArrayLike<number>,
  count: number,
  outNearest: Int32Array,
  outBest: Float64Array,
  outS1: Float64Array,
  outS2: Float64Array,
  hints?: ArrayLike<number>,
  scratch?: ReturnType<typeof createPacketScratch>,
): void {
  if (count <= 0) return;
  const { solid, root, hint: defaultHint } = part;
  const { bounds, nodes, triangleCoeffs, rise, nodeSlabs } = solid;
  if (root === null) {
    for (let q: number = 0; q < count; ++q) {
      outNearest[q] = -1;
      outBest[q] = 0;
      outS1[q] = 0;
      outS2[q] = 0;
    }
    return;
  }
  if (triangleCoeffs === undefined || part.leaves !== undefined) {
    const shared = new Float64Array(3);
    const scalar = createNearestScratch();
    // A pruned leaf list already has no common descent to share.
    for (let q: number = 0; q < count; ++q) {
      const x: number = xs[q]!;
      const y: number = ys[q]!;
      const z: number = zs[q]!;
      const limit: number = limits[q]!;
      const query: typeof part = hints === undefined
        ? part
        : { ...part, hint: hints[q]! };
      const id: number = nearestLoftTriangle(query, x, y, z, limit, shared, solid, scalar);
      outNearest[q] = id;
      if (id === -2) {
        const reach: number = (limit > 0 ? limit : 0) + rise;
        outBest[q] = reach * reach;
        outS1[q] = 0;
        outS2[q] = 0;
      } else {
        outBest[q] = shared[0]!;
        outS1[q] = shared[1]!;
        outS2[q] = shared[2]!;
      }
    }
    return;
  }
  const { xs: px, ys: py, zs: pz, limits: limit2s, reaches, ceilings, hints: seeded, stack, least, hit, shared, winners } =
    scratch && scratch.xs.length >= Math.min(count, LANES)
      ? scratch
      : createPacketScratch(Math.min(count, LANES));
  try {
    for (let base: number = 0; base < count; base += LANES) {
      const length: number = Math.min(LANES, count - base);
      let active: number = 0;
      for (let i: number = 0; i < length; ++i) {
        const q: number = base + i;
        const x: number = xs[q]!;
        const y: number = ys[q]!;
        const z: number = zs[q]!;
        const limit: number = limits[q]!;
        const reach: number = (limit > 0 ? limit : 0) + rise;
        const limit2: number = reach * reach;
        outBest[q] = limit2;
        outS1[q] = 0;
        outS2[q] = 0;
        if (needsLoftLength(bounds, x, y, z, reach, limit2)) {
          const hint: number = hints === undefined
            ? (defaultHint ?? -1)
            : hints[q]!;
          const id: number = nearestLoftTriangleByLength(
            solid,
            root,
            hint,
            x,
            y,
            z,
            reach,
            shared,
          );
          outNearest[q] = id;
          if (id >= 0) {
            outBest[q] = shared[0]!;
            outS1[q] = shared[1]!;
            outS2[q] = shared[2]!;
          }
          continue;
        }
        const whole: number = loftBoxDistance(bounds, 0, x, y, z);
        if (
          limit < Infinity &&
          reach > 0 &&
          !loftBoxInReach(bounds, 0, x, y, z, reach, limit2, whole)
        ) {
          outNearest[q] = -2;
          continue;
        }
        const hint: number = hints === undefined
          ? (defaultHint ?? -1)
          : hints[q]!;
        outNearest[q] = -1;
        let ceiling: number = limit2 +
          (8 * Number.EPSILON * limit2 +
          8 * Number.MIN_VALUE);
        if (hint >= 0) {
          const d: number = projectLoftTriangle(
            solid,
            triangleCoeffs,
            hint,
            x,
            y,
            z,
            limit2,
            ceiling,
            shared,
          );
          if (
            compareLoftWitness(
              solid,
              hint,
              x,
              y,
              z,
              reach,
              d,
              limit2,
              ceiling,
              -1,
              0,
              0,
              shared,
              winners,
              i,
            )
          ) {
            ceiling =
              d + (8 * Number.EPSILON * d +
              8 * Number.MIN_VALUE) + shared[0]!;
            outNearest[q] = hint;
            outBest[q] = d;
            outS1[q] = shared[1]!;
            outS2[q] = shared[2]!;
          }
        }
        const box: number = root === 0
          ? whole
          : loftBoxDistance(bounds, root, x, y, z);
        const minimum: number = refine(root, x, y, z, box, ceiling);
        if (minimum > ceiling) continue;
        active |= 1 << i;
        px[i] = x;
        py[i] = y;
        pz[i] = z;
        limit2s[i] = limit2;
        reaches[i] = reach;
        ceilings[i] = ceiling;
        seeded[i] = hint;
      }
      if (active !== 0) visit(root, active, base);
      if (winners.length) winners.length = 0;
    }
  } finally {
    if (winners.length) winners.length = 0;
  }

  function refine(
    node: number, x: number, y: number, z: number, box: number, best: number,
  ): number {
    if (box > best || nodeSlabs === undefined) return box;
    const s: number = 5 * node;
    const ux: number = nodeSlabs[s]!;
    const uy: number = nodeSlabs[s + 1]!;
    const uz: number = nodeSlabs[s + 2]!;
    if (ux === 0 && uy === 0 && uz === 0) return box;
    const qx: number = ux * x;
    const qy: number = uy * y;
    const qz: number = uz * z;
    const dot: number = qx + qy + qz;
    const lo: number = nodeSlabs[s + 3]!;
    const raw: number = dot < lo ? lo - dot : dot - nodeSlabs[s + 4]!;
    if (raw <= 0 || raw * raw <= box) return box;
    const gap: number =
      raw -
      (8 * Number.EPSILON *
        ((qx < 0 ? -qx : qx) + (qy < 0 ? -qy : qy) + (qz < 0 ? -qz : qz) + raw) +
        8 * Number.MIN_VALUE);
    if (gap <= 0) return box;
    const square: number = gap * gap;
    if (square === Infinity) return box;
    const slab: number = square * (1 - 4 * Number.EPSILON);
    if (slab > best) return slab;
    return refineLoftBoxDistance(
      nodeSlabs,
      s,
      bounds,
      node,
      x,
      y,
      z,
      box,
      best,
    );
  }

  function visit(node: number, mask: number, base: number): void {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second <= 0) {
      const end: number = first - second;
      for (let bits: number = mask; bits !== 0; bits &= bits - 1) {
        const i: number = 31 - Math.clz32(bits & -bits);
        const q: number = base + i;
        let best: number = outBest[q]!;
        let ceiling: number = ceilings[i]!;
        let nearest: number = outNearest[q]!;
        for (let k: number = first; k < end; ++k) {
          if (k === seeded[i]) continue;
          const d: number = projectLoftTriangle(
            solid,
            triangleCoeffs!,
            k,
            px[i]!,
            py[i]!,
            pz[i]!,
            limit2s[i]!,
            ceiling,
            shared,
          );
          if (d < Infinity) {
            const reachI: number = reaches[i]!;
            let take: boolean;
            if (best === Infinity || reachI <= 0) {
              take = d < best;
            } else {
              const err: number =
                shared[0]! + (8 * Number.EPSILON * d + 8 * Number.MIN_VALUE);
              if (d + err < best - (ceiling - best)) {
                if (winners[i] !== undefined) winners[i] = undefined;
                take = true;
              } else if (d - err > ceiling) {
                take = false;
              } else {
                take = compareLoftWitness(
                  solid,
                  k,
                  px[i]!,
                  py[i]!,
                  pz[i]!,
                  reachI,
                  d,
                  best,
                  ceiling,
                  nearest,
                  outS1[q]!,
                  outS2[q]!,
                  shared,
                  winners,
                  i,
                );
              }
            }
            if (take) {
              best = d;
              ceiling =
                best + (8 * Number.EPSILON * best +
                8 * Number.MIN_VALUE) + shared[0]!;
              nearest = k;
              outS1[q] = shared[1]!;
              outS2[q] = shared[2]!;
            }
          }
        }
        outNearest[q] = nearest;
        outBest[q] = best;
      }
      return;
    }

    let left: number = 0;
    let right: number = 0;
    for (let bits: number = mask; bits !== 0; bits &= bits - 1) {
      const bit: number = bits & -bits;
      const i: number = 31 - Math.clz32(bit);
      const x: number = px[i]!;
      const y: number = py[i]!;
      const z: number = pz[i]!;
      const q: number = base + i;
      const best: number = outBest[q]!;
      const limit2: number = limit2s[i]!;
      const ceiling: number = ceilings[i]!;
      const one: number = refine(
        first,
        x,
        y,
        z,
        loftBoxDistance(bounds, first, x, y, z),
        ceiling,
      );
      const two: number = refine(
        second,
        x,
        y,
        z,
        loftBoxDistance(bounds, second, x, y, z),
        ceiling,
      );
      const hitOne: boolean = one <= ceiling;
      const hitTwo: boolean = two <= ceiling;
      if (hitOne && hitTwo) {
        // From this fork the two visits depend on the lane's next witness.
        // Finish in distance order without splitting and merging masks again.
        stack[0] = one < two ? second : first;
        least[0] = Math.max(one, two);
        hit[0] = best;
        hit[1] = outS1[q]!;
        hit[2] = outS2[q]!;
        outNearest[q] = searchLoftSubtree(
          solid, one < two ? first : second, x, y, z, limit2, reaches[i]!, seeded[i]!, outNearest[q]!,
          hit, shared, stack, least, 1, ceiling, winners, i,
        );
        outBest[q] = hit[0]!;
        outS1[q] = hit[1]!;
        outS2[q] = hit[2]!;
      } else if (hitOne) left |= bit;
      else if (hitTwo) right |= bit;
    }
    if (left !== 0) visit(first, left, base);
    if (right !== 0) visit(second, right, base);
  }
}
