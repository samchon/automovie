import { prepareHumanHarmonicField } from "../skin-rig/prepareHumanHarmonicField";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Spread the deltoid's turn through the existing arm and trunk overlap.
 * Only transferred mixed rows move. The axial twist distribution, shoulder
 * to chest ratio and every unrelated influence stay as the donor supplied.
 * Seam copies use their representative's neighbourhood on both charts.
 */
export function relaxHumanArmWeights(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
): void {
  const { palette, rows, coincident, positions, indices } = binding;
  const arm = palette.map((name) =>
    name.startsWith("rightUpperArm") ? 1 : name.startsWith("leftUpperArm") ? -1 : 0);
  if (!arm.some(Boolean)) return;
  const shoulder = palette.map((name) =>
    name === "rightShoulder" ? 1 : name === "leftShoulder" ? -1 : 0);
  const trunk = palette.map((name) => name === "chest" || name === "upperChest" || name === "spine");
  const count = coincident.length;
  if (!count) return;
  const stride = weights.length / count;
  const rowOf = new Int32Array(count).fill(-1);
  const boundary = new Float64Array(count);
  const vertices: number[] = [];
  const sides: number[] = [];
  const carriers: number[] = [];
  for (let v = 0; v < count; ++v) {
    if (coincident[v] !== v) continue;
    const first = stride * v, last = first + stride;
    let left = 0, right = 0, chest = 0, leftShoulder = 0, rightShoulder = 0;
    for (let k = first; k < last; ++k) {
      const slot = slots[k]!;
      const w = weights[k]!;
      if (arm[slot] === 1) right += w;
      else if (arm[slot] === -1) left += w;
      else if (trunk[slot]) chest += w;
      else if (shoulder[slot] === 1) rightShoulder += w;
      else if (shoulder[slot] === -1) leftShoulder += w;
    }
    const side = positions[v * 3 + 2]! > 0 ? 1 : -1;
    const own = side === 1 ? right : left;
    const carrier = chest + (side === 1 ? rightShoulder : leftShoulder);
    if (rows.starts[v]! < 0 || own <= 0 || carrier <= 0) {
      // Fixed neighbours constrain the same conditional share as mobile
      // rows. A wholly unrelated row supplies no arm or trunk boundary.
      boundary[v] = own + carrier > 0 ? own / (own + carrier) : -1;
      continue;
    }
    boundary[v] = own;
    rowOf[v] = vertices.length;
    vertices.push(v);
    sides.push(side);
    carriers.push(carrier);
  }
  if (!vertices.length) return;

  // PMP 40d0f15a, src/pmp/algorithms/parameterization.cpp:120-154.
  // Restrict the clamped cotangent Dirichlet system to the overlap,
  // prescribing arm shares on the boundary instead of UV coordinates.
  const local = new Map<number, number>();
  const patch: number[] = [];
  const points: number[] = [];
  const triangles: number[] = [];
  function vertex(v: number): number {
    const known = local.get(v);
    if (known !== undefined) return known;
    const index = patch.length;
    local.set(v, index);
    patch.push(v);
    points.push(positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!);
    return index;
  }
  for (let h = 0; h < indices.length; h += 3) {
    const a = coincident[indices[h]!]!, b = coincident[indices[h + 1]!]!, c = coincident[indices[h + 2]!]!;
    if (rowOf[a]! < 0 && rowOf[b]! < 0 && rowOf[c]! < 0) continue;
    if (boundary[a]! < 0 || boundary[b]! < 0 || boundary[c]! < 0) continue;
    triangles.push(vertex(a), vertex(b), vertex(c));
  }
  const field = prepareHumanHarmonicField(
    points, triangles, Int32Array.from(patch, (_, i) => i),
    Uint8Array.from(patch, (v) => rowOf[v]! >= 0 ? 1 : 0),
  );
  if (!field) return;
  const rhs = new Float64Array(field.nodes.length);
  const complement = new Float64Array(field.nodes.length);
  field.boundary((i, j, weight) => {
    const fraction = boundary[patch[j]!]!;
    rhs[i] = rhs[i]! + weight * fraction;
    complement[i] = complement[i]! + weight * (1 - fraction);
  });
  const values = field.solve(rhs);
  const others = field.solve(complement);
  for (let node = 0; node < field.nodes.length; ++node) {
    const v = patch[field.nodes[node]!]!, i = rowOf[v]!, side = sides[i]!;
    const sum = values[node]! + others[node]!;
    if (!(sum > 0)) throw new Error("A deltoid component has no fixed arm or trunk boundary.");
    // Subtracting a near-unit arm fraction from one loses precision in
    // a small carrier. Preserve each group's original mass explicitly.
    const own = boundary[v]!, carrier = carriers[i]!;
    const total = own + carrier;
    const next = Math.max(0, Math.min(1, values[node]! / sum));
    const start = stride * v, end = start + stride;
    for (let k = start; k < end; ++k) {
      const slot = slots[k]!;
      if (arm[slot] === side) weights[k] = (weights[k]! / own) * (total * next);
      else if (trunk[slot] || shoulder[slot] === side)
        weights[k] = (weights[k]! / carrier) * (total * (1 - next));
    }
  }
  // Packing has already scattered seam aliases. Copy the new influences
  // in their identical slot order before the independent facial passes.
  for (let v = 0; v < count; ++v) {
    const first = coincident[v]!;
    if (first !== v && rowOf[first]! >= 0)
      for (let k = 0; k < stride; ++k) weights[v * stride + k] = weights[first * stride + k]!;
  }
}
