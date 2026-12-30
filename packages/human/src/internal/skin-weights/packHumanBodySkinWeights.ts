import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Pack each vertex's row into up to `slots` influences with one sparsemax projection.
 *
 * A vertex without a row, or with a row without weight, keeps a row of zeros, which
 * `admitHumanSkinRows` refuses by its part.
 */
export function packHumanBodySkinWeights({ palette, rows, slots }: {
  readonly palette: readonly string[];
  readonly rows: IHumanBodyWeightDenseRows;
  readonly slots: 4 | 8;
}): { boneIndices: number[]; weights: number[] } {
  const count: number = rows.starts.length;
  const boneIndices: number[] = new Array<number>(slots * count).fill(0);
  const weights: number[] = new Array<number>(slots * count).fill(0);
  const largest: Float64Array = new Float64Array(slots + 1);
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const entrySlots: Int32Array = new Int32Array(palette.length);
  const entryWeights: Float64Array = new Float64Array(palette.length);
  for (let v: number = 0; v < count; ++v) {
    const start: number = rows.starts[v]!;
    const listed: number = start < 0 ? 0 : rows.counts[v]!;
    if (listed > 0 && listed <= slots) {
      let sum: number = 0;
      let ok: boolean = true;
      for (let k: number = 0; k < listed; ++k) {
        const w: number = rows.weights[start + k]!;
        if (!(w >= 0)) {
          ok = false;
          break;
        }
        sum += w;
      }
      if (ok && sum > 0) {
        const inv: number = Math.abs(sum - 1) <= 1e-12 ? 1 : 1 / sum;
        const base: number = slots * v;
        for (let k: number = 0; k < listed; ++k) {
          boneIndices[base + k] = rows.slots[start + k]!;
          weights[base + k] = rows.weights[start + k]! * inv;
        }
        continue;
      }
    }
    for (let k: number = 0; k < listed; ++k) {
      const slot: number = rows.slots[start + k]!;
      used[k] = slot;
      accumulated[slot] = rows.weights[start + k]!;
    }
    packHumanSkinSlotWeights(
      accumulated,
      used,
      listed,
      slots,
      largest,
      entrySlots,
      entryWeights,
      boneIndices,
      weights,
      slots * v,
    );
  }
  return { boneIndices, weights };
}
