import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Pack each vertex's body weights into up to `slots` (4 or 8) influences with
 * one sparsemax projection.
 *
 * A vertex with a transferred row is read from `rows`, and any other from its
 * packed one. Each seam copy takes its group's first vertex's binding, so copies move
 * together. Each omitted output reuses and resizes its corresponding input.
 * The two streams must remain distinct even when one is written out of place.
 */
export function packHumanBodySkinWeights(props: {
  coincident: Int32Array;
  palette: readonly AutoMovieSkinJoint[];
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  boneIndices: number[];
  weights: number[];
  rows?: IHumanBodyWeightDenseRows;
  slots?: 4 | 8;
  outBoneIndices?: number[];
  outWeights?: number[];
}): void {
  const {
    coincident,
    palette,
    paletteIndex,
    boneIndices,
    weights,
    rows,
  } = props;
  const count: number = coincident.length;
  const inStride: number = count === 0 ? 4 : boneIndices.length / count;
  const slots: 4 | 8 = props.slots ?? 4;
  const outBoneIndices: number[] = props.outBoneIndices ?? boneIndices;
  const outWeights: number[] = props.outWeights ?? weights;
  if (
    outWeights === outBoneIndices ||
    outBoneIndices === weights ||
    outWeights === boneIndices
  )
    throw new Error("Skin indices and weights require separate storage.");
  // Scatter seam copies in original order, after their representatives.
  // On expansion align the unread input to the end of the output. After
  // writing row v there are (count - v - 1) * (slots - inStride) spare
  // entries before the next source row. copyWithin handles overlap.
  const length: number = slots * count;
  function align(input: number[], output: number[]): number {
    if (input !== output || inStride >= slots) return 0;
    const offset: number = length - input.length;
    input.length = length;
    input.copyWithin(offset, 0, length - offset);
    return offset;
  }
  const boneStart: number = align(boneIndices, outBoneIndices);
  const weightStart: number = align(weights, outWeights);
  const paletteCount: number = palette.length;
  const slotTables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
    palette,
    paletteIndex,
    "hips",
  );
  const largest: Float64Array = new Float64Array(slots + 1);
  const accumulated: Float64Array = new Float64Array(paletteCount);
  const used: Int32Array = new Int32Array(paletteCount);
  const usedMark: Uint8Array = new Uint8Array(paletteCount);
  const entrySlots: Int32Array = new Int32Array(paletteCount);
  const entryWeights: Float64Array = new Float64Array(paletteCount);
  const rowStarts: Int32Array | undefined = rows?.starts;
  const rowCounts: Int32Array | undefined = rows?.counts;
  const rowSlots: Int32Array | undefined = rows?.slots;
  const rowWeights: Float64Array | undefined = rows?.weights;
  for (let v: number = 0; v < count; ++v) {
    const outOff: number = slots * v;
    const first: number = coincident[v]!;
    if (first !== v) {
      const from: number = slots * first;
      for (let k: number = 0; k < slots; ++k) {
        outBoneIndices[outOff + k] = outBoneIndices[from + k]!;
        outWeights[outOff + k] = outWeights[from + k]!;
      }
      continue;
    }
    let usedCount: number = 0;
    const start: number = rowStarts === undefined ? -1 : rowStarts[v]!;
    if (start >= 0) {
      const rc: number = rowCounts![v]!;
      if (rc === 1) {
        const w0: number = rowWeights![start]!;
        if (w0 > 1e-9) {
          const s0: number = rowSlots![start]!;
          if (s0 >= paletteCount)
            throw new Error("A body weight names a joint outside the palette.");
          outBoneIndices[outOff] = s0;
          outWeights[outOff] = 1;
          for (let k: number = 1; k < slots; ++k) {
            outBoneIndices[outOff + k] = s0;
            outWeights[outOff + k] = 0;
          }
          continue;
        }
      }
      const end: number = start + rc;
      for (let d: number = start; d < end; ++d) {
        const weight: number = rowWeights![d]!;
        if (weight <= 0) continue;
        const slot: number = rowSlots![d]!;
        if (slot >= paletteCount)
          throw new Error("A body weight names a joint outside the palette.");
        if (usedMark[slot] === 0) {
          usedMark[slot] = 1;
          used[usedCount++] = slot;
        }
        accumulated[slot] = accumulated[slot]! + weight;
      }
    } else {
      const bOff: number = boneStart + inStride * v;
      const wOff: number = weightStart + inStride * v;
      let singleSlot: number = -1;
      let singleWeight: number = 0;
      let multiple: boolean = false;
      for (let k: number = 0; k < inStride; ++k) {
        const weight: number = weights[wOff + k]!;
        if (weight <= 0) continue;
        const slot: number = boneIndices[bOff + k]!;
        if (slot >= paletteCount)
          throw new Error("A body weight names a joint outside the palette.");
        if (singleSlot === -1) {
          singleSlot = slot;
          singleWeight = weight;
        } else if (singleSlot === slot) {
          singleWeight += weight;
        } else {
          multiple = true;
          break;
        }
      }
      if (!multiple) {
        if (singleSlot >= 0 && singleWeight > 1e-9) {
          outBoneIndices[outOff] = singleSlot;
          outWeights[outOff] = 1;
          for (let k: number = 1; k < slots; ++k) {
            outBoneIndices[outOff + k] = singleSlot;
            outWeights[outOff + k] = 0;
          }
          continue;
        }
        if (singleSlot === -1) {
          const fallback: number = slotTables.fallbackSlot;
          outBoneIndices[outOff] = fallback;
          outWeights[outOff] = 1;
          for (let k: number = 1; k < slots; ++k) {
            outBoneIndices[outOff + k] = fallback;
            outWeights[outOff + k] = 0;
          }
          continue;
        }
      }
      for (let k: number = 0; k < inStride; ++k) {
        const weight: number = weights[wOff + k]!;
        if (weight <= 0) continue;
        const slot: number = boneIndices[bOff + k]!;
        if (slot >= paletteCount)
          throw new Error("A body weight names a joint outside the palette.");
        if (usedMark[slot] === 0) {
          usedMark[slot] = 1;
          used[usedCount++] = slot;
        }
        accumulated[slot] = accumulated[slot]! + weight;
      }
    }
    if (usedCount === 1) {
      const s0: number = used[0]!;
      const w0: number = accumulated[s0]!;
      usedMark[s0] = 0;
      accumulated[s0] = 0;
      const outSlot: number = w0 > 1e-9 ? s0 : slotTables.fallbackSlot;
      outBoneIndices[outOff] = outSlot;
      outWeights[outOff] = 1;
      for (let k: number = 1; k < slots; ++k) {
        outBoneIndices[outOff + k] = outSlot;
        outWeights[outOff + k] = 0;
      }
      continue;
    }
    for (let i: number = 0; i < usedCount; ++i) usedMark[used[i]!] = 0;
    packHumanSkinSlotWeights(
      accumulated,
      used,
      usedCount,
      slots,
      slotTables,
      largest,
      entrySlots,
      entryWeights,
      outBoneIndices,
      outWeights,
      outOff,
    );
  }
  outWeights.length = length;
  outBoneIndices.length = length;
}
