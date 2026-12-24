import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Pack each vertex's row into up to `slots` influences with one sparsemax projection.
 *
 * Each seam copy takes the binding of the first vertex at its position, so copies move
 * together.
 *
 * @throws {Error} If a first vertex has no row, or a row without weight.
 */
export function packHumanBodySkinWeights({ coincident, palette, paletteIndex, rows, slots }: {
  readonly coincident: Int32Array;
  readonly palette: readonly AutoMovieSkinJoint[];
  readonly paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  readonly rows: IHumanBodyWeightDenseRows;
  readonly slots: 4 | 8;
}): { boneIndices: number[]; weights: number[] } {
  const count: number = coincident.length;
  const boneIndices: number[] = new Array<number>(slots * count).fill(0);
  const weights: number[] = new Array<number>(slots * count).fill(0);
  const tables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(palette, paletteIndex);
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
    if (
      !packHumanSkinSlotWeights(
        accumulated,
        used,
        listed,
        slots,
        tables,
        largest,
        entrySlots,
        entryWeights,
        boneIndices,
        weights,
        slots * v,
      )
    )
      throw new Error(`Vertex ${v} of the skin follows no joint.`);
  }
  return { boneIndices, weights };
}
