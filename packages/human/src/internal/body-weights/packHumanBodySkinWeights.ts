import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Pack each vertex's row into up to `slots` influences with one sparsemax projection.
 *
 * Each seam copy takes the binding of the first vertex at its position, so copies move
 * together. A vertex without a row, or with a row without weight, keeps a row of zeros, which
 * `admitHumanSkinRows` refuses by its part.
 */
export function packHumanBodySkinWeights({ coincident, palette, rows, slots }: {
  readonly coincident: Int32Array;
  readonly palette: readonly string[];
  readonly rows: IHumanBodyWeightDenseRows;
  readonly slots: 4 | 8;
}): { boneIndices: number[]; weights: number[] } {
  const count: number = coincident.length;
  const boneIndices: number[] = new Array<number>(slots * count).fill(0);
  const weights: number[] = new Array<number>(slots * count).fill(0);
  const largest: Float64Array = new Float64Array(slots + 1);
  const accumulated: Float64Array = new Float64Array(palette.length);
  const used: Int32Array = new Int32Array(palette.length);
  const entrySlots: Int32Array = new Int32Array(palette.length);
  const entryWeights: Float64Array = new Float64Array(palette.length);
  for (let v: number = 0; v < count; ++v) {
    const first: number = coincident[v]!;
    if (first !== v) {
      for (let k: number = 0; k < slots; ++k) {
        boneIndices[slots * v + k] = boneIndices[slots * first + k]!;
        weights[slots * v + k] = weights[slots * first + k]!;
      }
      continue;
    }
    const start: number = rows.starts[v]!;
    const listed: number = start < 0 ? 0 : rows.counts[v]!;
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
