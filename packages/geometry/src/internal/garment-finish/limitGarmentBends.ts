import { hypotBinary64 } from "../binary64/binary64Operations";
import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Project free drawing offsets onto the separation half-spaces, preserving
 * every solved point and the displacement bounds used by the search.
 *
 * Zero displacement is feasible for every pair. If a complete sweep leaves
 * a residual, the affected connected component can always be contracted
 * toward zero. Thus the sweep budget affects smoothness, never acceptance.
 */
export function limitGarmentBends(
  moved: Float64Array,
  free: Uint8Array,
  reach: Float64Array,
  pairs: readonly number[],
  terms: readonly number[],
  farthest: number,
  tolerance: number,
): void {
  if (!pairs.length) return;
  const enough = Math.max(0, tolerance);
  // Spend at most one sweep per binary place between bend and resolution
  // before using the direct feasible correction. A zero tolerance still has
  // a finite rounding scale and is enforced by the final residual test.
  const resolution = Math.max(enough, weldDistance(farthest), Number.MIN_VALUE);
  let budget = 1;
  for (let span = farthest; span > resolution; span /= 2) ++budget;
  for (let round = 0; round < budget; ++round) {
    let changed = false;
    for (let i = 0, k = 0; i < pairs.length; i += 4, k += 7) {
      const lack = residual(i, k);
      if (lack <= enough) continue;
      const v = pairs[i]!, a = pairs[i + 1]!, b = pairs[i + 2]!, c = pairs[i + 3]!;
      const u = terms[k]!, w = terms[k + 1]!, t = terms[k + 2]!;
      const fv = free[v]!, fa = u * free[a]!, fb = w * free[b]!, fc = t * free[c]!;
      const norm = fv + fa * u + fb * w + fc * t;
      if (!(norm > 0) || lack > Number.MAX_VALUE * Math.min(1, norm)) continue;
      const push = lack / norm;
      for (let axis = 0; axis < 3; ++axis) {
        const step = push * terms[k + 3 + axis]!;
        moved[3 * v + axis]! += fv * step;
        moved[3 * a + axis]! -= fa * step;
        moved[3 * b + axis]! -= fb * step;
        moved[3 * c + axis]! -= fc * step;
      }
      changed = true;
    }
    if (!changed) break;
    // The projection of another vertex can increase this vertex's bend.
    // Restore its search ball before accepting any solution.
    for (let v = 0; v < free.length; ++v) {
      if (!free[v]) continue;
      const at = 3 * v;
      const length = hypotBinary64(moved[at]!, moved[at + 1]!, moved[at + 2]!);
      if (length > reach[v]!) contract(v, reach[v]! / length);
    }
  }

  // A later projection can invalidate an earlier pair. Inspect the finished
  // sweep and allocate component labels only if there is an actual conflict.
  let first = 0;
  while (first < pairs.length && residual(first, 7 * (first / 4)) <= enough) first += 4;
  if (first === pairs.length) return;
  const parent = createDisjointSet(free.length);
  for (let i = 0; i < pairs.length; i += 4) {
    let root = -1;
    for (let j = 0; j < 4; ++j) {
      const vertex = pairs[i + j]!;
      if (!free[vertex]) continue;
      if (root < 0) root = vertex;
      else joinDisjointSet(parent, root, vertex);
    }
  }
  const scales = new Map<number, number>();
  for (let i = first, k = 7 * (first / 4); i < pairs.length; i += 4, k += 7) {
    const lack = residual(i, k);
    if (lack <= enough) continue;
    // residual(s) = base + s * (lack - base), with base <= 0.
    const base = terms[k + 6]!;
    const scale = (enough / 2 - base) / (lack - base);
    for (let j = 0; j < 4; ++j) {
      const vertex = pairs[i + j]!;
      if (!free[vertex]) continue;
      const root = findDisjointSet(parent, vertex);
      scales.set(root, Math.min(scales.get(root) ?? 1, scale));
      break;
    }
  }
  for (let v = 0; v < free.length; ++v) {
    if (!free[v]) continue;
    const scale = scales.get(findDisjointSet(parent, v));
    if (scale !== undefined) contract(v, scale);
  }

  // Rounding may erase the slack at zero tolerance. Unbending the affected
  // component then satisfies every incident pair at its solved separation.
  const unbend = new Set<number>();
  for (let i = 0, k = 0; i < pairs.length; i += 4, k += 7) {
    if (residual(i, k) <= enough) continue;
    for (let j = 0; j < 4; ++j) {
      const vertex = pairs[i + j]!;
      if (free[vertex]) unbend.add(findDisjointSet(parent, vertex));
    }
  }
  if (unbend.size)
    for (let v = 0; v < free.length; ++v)
      if (free[v] && unbend.has(findDisjointSet(parent, v)))
        moved.fill(0, 3 * v, 3 * v + 3);

  function residual(i: number, k: number): number {
    const v = pairs[i]!, a = pairs[i + 1]!, b = pairs[i + 2]!, c = pairs[i + 3]!;
    let lack = terms[k + 6]!;
    for (let axis = 0; axis < 3; ++axis)
      lack -= terms[k + 3 + axis]! * (moved[3 * v + axis]! -
        terms[k]! * moved[3 * a + axis]! -
        terms[k + 1]! * moved[3 * b + axis]! -
        terms[k + 2]! * moved[3 * c + axis]!);
    return lack;
  }

  function contract(vertex: number, scale: number): void {
    for (let axis = 0; axis < 3; ++axis)
      moved[3 * vertex + axis]! *= scale;
  }
}
