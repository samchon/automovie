import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { HUMAN_BODY_MATCH_COSINE } from "./HUMAN_BODY_MATCH_COSINE";
import type { IHumanBodyRowBinding } from "./IHumanBodyRowBinding";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { createHumanBodyWeightDenseRows } from "./createHumanBodyWeightDenseRows";
import { inpaintHumanBodyWeights } from "./inpaintHumanBodyWeights";
import { measureHumanBodyMatchReach } from "./measureHumanBodyMatchReach";
import { shareHumanTemplateTriangle } from "./shareHumanTemplateTriangle";
import { smoothHumanBodyWeights } from "./smoothHumanBodyWeights";

/**
 * Transfer the template's vertices themselves onto a skin.
 *
 * The three steps are those that carry the weights: match, inpaint and smooth
 * of Abdrashitov et al. 2023 (rin-23/RobustSkinWeightsTransferCode a60263c,
 * `src/utils.py`, MIT). Each is linear in what the template holds, so one row
 * of template vertices per skin vertex carries any of its fields as the
 * weights are carried. A displacement carried otherwise parts from the weights
 * where the skin's fold has no match, and the skin tears there.
 *
 * An anchored vertex, which the template has no counterpart for, stays still.
 *
 * @param input The skin of the weight transfer, with its anchored rows.
 * @param registration The template laid on that skin.
 * @param moving One at each template vertex that the field can move. The
 *   others share the last column.
 * @returns Per first seam copy, its row over `vertices`; the slot past the
 *   last one holds the share that stays still.
 */
export function transferHumanTemplateVertices(
  input: IHumanBodyWeightBinding,
  registration: IHumanBodyTemplateRegistration,
  moving: Uint8Array,
): { vertices: Int32Array; rows: IHumanBodyWeightDenseRows } {
  const { positions, normals, coincident }: IHumanBodyWeightBinding = input;
  const { template, surface }: IHumanBodyTemplateRegistration = registration;
  const reach: number = measureHumanBodyMatchReach(positions);
  const slots: Int32Array = new Int32Array(moving.length);
  const vertices: number[] = [];
  for (let v: number = 0; v < moving.length; ++v)
    if (moving[v] === 1) slots[v] = vertices.push(v) - 1;
  const still: number = vertices.length;
  for (let v: number = 0; v < moving.length; ++v)
    if (moving[v] === 0) slots[v] = still;

  const rows: IHumanBodyWeightDenseRows = createHumanBodyWeightDenseRows(
    coincident.length,
  );
  const missing: number[] = [];
  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const corners: Int32Array = new Int32Array(3);
  const shares: Float64Array = new Float64Array(3);
  const values: Float64Array = new Float64Array(still + 1);
  const used: Int32Array = new Int32Array(3);
  for (let v: number = 0; v < coincident.length; ++v) {
    if (coincident[v] !== v || anchored(v)) continue;
    if (!match(v)) {
      missing.push(v);
      continue;
    }
    let count: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      if (shares[k] === 0) continue;
      const slot: number = slots[corners[k]!]!;
      if (values[slot] === 0) used[count++] = slot;
      values[slot] = values[slot]! + shares[k]!;
    }
    appendHumanBodyWeightDenseRow(rows, v, used, count, values, 1);
    for (let i: number = 0; i < count; ++i) values[used[i]!] = 0;
  }
  const binding: IHumanBodyRowBinding = {
    positions,
    indices: input.indices,
    coincident,
    boneIndices: new Int32Array(input.boneIndices.length).fill(still),
    weights: input.weights,
    rows,
    palette: [...vertices, "still"],
  };
  inpaintHumanBodyWeights(binding, missing);
  smoothHumanBodyWeights(binding, missing, reach);
  return { vertices: Int32Array.from(vertices), rows };

  function anchored(v: number): boolean {
    for (let k: number = 4 * v; k < 4 * v + 4; ++k)
      if (input.weights[k] !== 0) return true;
    return false;
  }

  /** `find_matches_closest_surface` of the source, into `corners` and `shares`. */
  function match(v: number): boolean {
    const o: number = 3 * v;
    const distance: number = surface.queryWithin(
      positions[o]!,
      positions[o + 1]!,
      positions[o + 2]!,
      reach,
      undefined,
      nearest,
    );
    if (distance > reach) return false;
    for (let k: number = 0; k < 3; ++k)
      corners[k] = template.indices[3 * nearest.triangle + k]!;
    shareHumanTemplateTriangle(
      registration.positions,
      corners,
      nearest.point,
      shares,
    );
    let dot: number = 0;
    let own: number = 0;
    let other: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      let n: number = 0;
      for (let k: number = 0; k < 3; ++k)
        n += shares[k]! * registration.normals[3 * corners[k]! + axis]!;
      const m: number = normals[o + axis]!;
      dot += n * m;
      own += m * m;
      other += n * n;
    }
    return dot > 0 && dot >= HUMAN_BODY_MATCH_COSINE * Math.sqrt(own * other);
  }
}
