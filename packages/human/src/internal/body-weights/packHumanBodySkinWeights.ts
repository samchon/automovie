import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Pack each vertex's body weights into up to `slots` (4 or 8) influences with
 * one sparsemax projection.
 *
 * A vertex that body weight transfer or inpainting rewrote is read from its
 * full row in `denseRowsCsr` or `denseRows`, and any other from its packed
 * one. Each seam copy takes its group's first vertex's binding, so copies move
 * together. Each omitted output reuses and resizes its corresponding input.
 * The two streams must remain distinct even when one is written out of place.
 */
export function packHumanBodySkinWeights(props: {
  coincident: Int32Array;
  palette: readonly AutoMovieSkinJoint[];
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  boneIndices: number[];
  weights: number[];
  denseRows?: ReadonlyMap<number, ReadonlyMap<AutoMovieSkinJoint, number>>;
  denseRowsCsr?: IHumanBodyWeightDenseRows;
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
    denseRows,
    denseRowsCsr,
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
  let usedCount: number = 0;
  function add(slot: number | undefined, weight: number): void {
    if (weight <= 0) return;
    if (slot === undefined || slot >= paletteCount)
      throw new Error("A body weight names a joint outside the palette.");
    if (usedMark[slot] === 0) {
      usedMark[slot] = 1;
      used[usedCount++] = slot;
    }
    accumulated[slot] = accumulated[slot]! + weight;
  }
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
    usedCount = 0;
    const start: number = denseRowsCsr?.starts[v] ?? -1;
    const denseRow: ReadonlyMap<AutoMovieSkinJoint, number> | undefined =
      denseRows?.get(v);
    if (start >= 0) {
      const end: number = start + denseRowsCsr!.counts[v]!;
      for (let d: number = start; d < end; ++d)
        add(denseRowsCsr!.slots[d]!, denseRowsCsr!.weights[d]!);
    } else if (denseRow !== undefined) {
      for (const [joint, w] of denseRow) add(paletteIndex.get(joint), w);
    } else {
      const inOff: number = inStride * v;
      for (let k: number = 0; k < inStride; ++k)
        add(
          boneIndices[boneStart + inOff + k]!,
          weights[weightStart + inOff + k]!,
        );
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
