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
  const rowOf = new Int32Array(count).fill(-1);
  const boundary = new Float64Array(count).fill(-1);
  const vertices: number[] = [];
  const proximals: number[] = [];
  const distals: number[] = [];
  for (let v = 0; v < count; ++v) {
    if (coincident[v] !== v) continue;
    const groups = positions[3 * v + 2]! < 0 ? left : right;
    let proximal = 0, distal = 0;
    for (let k = v * stride; k < (v + 1) * stride; ++k) {
      const slot = slots[k]!;
      if (groups[slot] === -1) proximal += weights[k]!;
      else if (groups[slot] === 1) distal += weights[k]!;
    }
    if (!proximal && !distal) continue;
    boundary[v] = distal / (proximal + distal);
    if (!proximal || !distal || rows.starts[v]! < 0) continue;
    rowOf[v] = vertices.length;
    vertices.push(v);
    proximals.push(proximal);
    distals.push(distal);
  }
  if (!vertices.length) return;
  const values = Float64Array.from(vertices, (v) => boundary[v]!);
  const degree = relaxHumanCarrierShares(binding, rowOf, boundary, values);
  for (const [i, v] of vertices.entries()) {
    if (!degree[i]) continue;
    const groups = positions[3 * v + 2]! < 0 ? left : right;
    const proximal = proximals[i]!, distal = distals[i]!, total = proximal + distal;
    const next = Math.max(0, Math.min(1, values[i]!));
    for (let k = v * stride; k < (v + 1) * stride; ++k) {
      const slot = slots[k]!;
      if (groups[slot] === -1) weights[k] = (weights[k]! / proximal) * (total * (1 - next));
      else if (groups[slot] === 1) weights[k] = (weights[k]! / distal) * (total * next);
    }
  }
  for (let v = 0; v < count; ++v) {
    const first = coincident[v]!;
    if (first !== v && rowOf[first]! >= 0)
      for (let k = 0; k < stride; ++k) weights[v * stride + k] = weights[first * stride + k]!;
  }
}
