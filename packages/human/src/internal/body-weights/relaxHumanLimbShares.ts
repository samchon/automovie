import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { relaxHumanCarrierShares } from "./relaxHumanCarrierShares";

/**
 * Diffuse the distal fraction over the joint. For each side, classify the
 * palette slots as proximal (-1), distal (+1) or unrelated (0). Keep each
 * group's internal proportions, including its axial twist carriers.
 */
export function relaxHumanLimbShares(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
  right: readonly number[],
  left: readonly number[],
): void {
  const { coincident, rows, positions } = binding;
  const count = coincident.length;
  if (!count) return;
  const stride = weights.length / count;
  const rightArr = Int8Array.from(right);
  const leftArr = right === left ? rightArr : Int8Array.from(left);
  const rowOf = new Int32Array(count).fill(-1);
  const boundary = new Float64Array(count).fill(-1);
  const vertices: number[] = [];
  const proximals: number[] = [];
  const distals: number[] = [];
  const rowStarts = rows.starts;
  let hasAlias: boolean = false;
  for (let v = 0; v < count; ++v) {
    if (coincident[v] !== v) {
      hasAlias = true;
      continue;
    }
    const groups = positions[3 * v + 2]! < 0 ? leftArr : rightArr;
    const first = v * stride;
    const w0 = weights[first]!;
    if (w0 === 1) {
      const g0 = groups[slots[first]!]!;
      if (g0 === 0) continue;
      boundary[v] = g0 === 1 ? 1 : 0;
      continue;
    }
    let proximal = 0, distal = 0;
    const end = first + stride;
    for (let k = first; k < end; ++k) {
      const w = weights[k]!;
      if (w === 0) continue;
      const g = groups[slots[k]!]!;
      if (g === -1) proximal += w;
      else if (g === 1) distal += w;
    }
    if (!proximal && !distal) continue;
    boundary[v] = distal / (proximal + distal);
    if (!proximal || !distal || rowStarts[v]! < 0) continue;
    rowOf[v] = vertices.length;
    vertices.push(v);
    proximals.push(proximal);
    distals.push(distal);
  }
  if (!vertices.length) return;
  const values = Float64Array.from(vertices, (v) => boundary[v]!);
  const degree = relaxHumanCarrierShares(binding, rowOf, boundary, values);
  for (let i = 0; i < vertices.length; ++i) {
    if (!degree[i]) continue;
    const v = vertices[i]!;
    const groups = positions[3 * v + 2]! < 0 ? leftArr : rightArr;
    const proximal = proximals[i]!, distal = distals[i]!, total = proximal + distal;
    const next = Math.max(0, Math.min(1, values[i]!));
    const proxTarget = total * (1 - next);
    const distTarget = total * next;
    const first = v * stride, end = first + stride;
    for (let k = first; k < end; ++k) {
      const g = groups[slots[k]!]!;
      if (g === -1) weights[k] = (weights[k]! / proximal) * proxTarget;
      else if (g === 1) weights[k] = (weights[k]! / distal) * distTarget;
    }
  }
  if (hasAlias) {
    for (let v = 0; v < count; ++v) {
      const first = coincident[v]!;
      if (first !== v && rowOf[first]! >= 0)
        for (let k = 0; k < stride; ++k) weights[v * stride + k] = weights[first * stride + k]!;
    }
  }
}
