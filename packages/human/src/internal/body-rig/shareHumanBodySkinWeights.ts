import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanBodyWeightDenseRows } from "../body-weights/IHumanBodyWeightDenseRows";
import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { packHumanSkinWeights } from "../skin-rig/packHumanSkinWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import { projectHumanSkinWeights } from "../skin-rig/projectHumanSkinWeights";
import { swapSkinJointSide } from "../skin-rig/swapSkinJointSide";
import type { IHumanBodyRig } from "./IHumanBodyRig";

/**
 * Share each vertex's weight on the body's segment families among their
 * helpers by the body rig's laws (`IHumanBodyRig.share`), and pack up to
 * `slots` (4 or 8) influences with one final sparsemax projection.
 *
 * A vertex's share depends on its rest place alone, and each seam copy takes
 * its group's first vertex's binding, so copies move together. When
 * `denseRowsCsr` or `denseRows` is supplied by body weight transfer and
 * inpainting, each transferred vertex keeps its full un-truncated row through
 * helper sharing before the single final slot projection.
 * Each omitted output reuses and resizes its corresponding input. The two
 * streams must remain distinct even when one is written out of place.
 */
export function shareHumanBodySkinWeights(props: {
  positions: ArrayLike<number>;
  coincident: Int32Array;
  palette: readonly AutoMovieSkinJoint[];
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  boneIndices: number[];
  weights: number[];
  share: IHumanBodyRig["share"];
  prepareSlotShare?: IHumanBodyRig["prepareSlotShare"];
  denseRows?: ReadonlyMap<number, ReadonlyMap<AutoMovieSkinJoint, number>>;
  denseRowsCsr?: IHumanBodyWeightDenseRows;
  slots?: 4 | 8;
  outBoneIndices?: number[];
  outWeights?: number[];
}): void {
  const {
    positions,
    coincident,
    palette,
    paletteIndex,
    boneIndices,
    weights,
    denseRows,
    denseRowsCsr,
  } = props;
  const count: number = positions.length / 3;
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
  const largest: Float64Array = new Float64Array(slots + 1);

  if (props.prepareSlotShare !== undefined) {
    const shareSlots = props.prepareSlotShare(palette, paletteIndex);
    const paletteCount: number = palette.length;
    const slotTables: IHumanSkinSlotTables = prepareHumanSkinSlotTables(
      palette,
      paletteIndex,
      "hips",
    );
    const accumulated: Float64Array = new Float64Array(paletteCount);
    const used: Int32Array = new Int32Array(paletteCount);
    const usedMark: Uint8Array = new Uint8Array(paletteCount);
    const entrySlots: Int32Array = new Int32Array(paletteCount);
    const entryWeights: Float64Array = new Float64Array(paletteCount);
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
      let loadedDense: boolean = false;
      if (denseRowsCsr !== undefined) {
        const start: number = denseRowsCsr.starts[v]!;
        if (start >= 0) {
          loadedDense = true;
          const end: number = start + denseRowsCsr.counts[v]!;
          for (let d: number = start; d < end; ++d) {
            const w: number = denseRowsCsr.weights[d]!;
            if (w <= 0) continue;
            const slot: number = denseRowsCsr.slots[d]!;
            if (usedMark[slot] === 0) {
              usedMark[slot] = 1;
              used[usedCount++] = slot;
            }
            accumulated[slot] = accumulated[slot]! + w;
          }
        }
      }
      if (!loadedDense) {
        const denseRow: ReadonlyMap<AutoMovieSkinJoint, number> | undefined =
          denseRows?.get(v);
        if (denseRow !== undefined) {
          for (const [joint, w] of denseRow) {
            if (w <= 0) continue;
            const slot: number | undefined = paletteIndex.get(joint);
            if (slot === undefined)
              throw new Error(
                `shareHumanBodySkinWeights: "${joint}" is not in the palette`,
              );
            if (usedMark[slot] === 0) {
              usedMark[slot] = 1;
              used[usedCount++] = slot;
            }
            accumulated[slot] = accumulated[slot]! + w;
          }
        } else {
          const inOff: number = inStride * v;
          for (let k: number = 0; k < inStride; ++k) {
            const w: number = weights[weightStart + inOff + k]!;
            if (w <= 0) continue;
            const slot: number = boneIndices[boneStart + inOff + k]!;
            if (usedMark[slot] === 0) {
              usedMark[slot] = 1;
              used[usedCount++] = slot;
            }
            accumulated[slot] = accumulated[slot]! + w;
          }
        }
      }
      const pOff: number = 3 * v;
      usedCount = shareSlots(
        positions[pOff]!,
        positions[pOff + 1]!,
        positions[pOff + 2]!,
        accumulated,
        used,
        usedMark,
        usedCount,
      );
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
    return;
  }

  const accumulated: Map<AutoMovieSkinJoint, number> = new Map();
  const point: AutoMovieVector3Tuple = [0, 0, 0];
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
    accumulated.clear();
    let loadedDense: boolean = false;
    if (denseRowsCsr !== undefined) {
      const start: number = denseRowsCsr.starts[v]!;
      if (start >= 0) {
        loadedDense = true;
        const end: number = start + denseRowsCsr.counts[v]!;
        for (let d: number = start; d < end; ++d) {
          const w: number = denseRowsCsr.weights[d]!;
          if (w <= 0) continue;
          const joint: AutoMovieSkinJoint = palette[denseRowsCsr.slots[d]!]!;
          accumulated.set(joint, (accumulated.get(joint) ?? 0) + w);
        }
      }
    }
    if (!loadedDense) {
      const denseRow: ReadonlyMap<AutoMovieSkinJoint, number> | undefined =
        denseRows?.get(v);
      if (denseRow !== undefined) {
        for (const [joint, w] of denseRow) {
          if (w <= 0) continue;
          accumulated.set(joint, (accumulated.get(joint) ?? 0) + w);
        }
      } else {
        const inOff: number = inStride * v;
        for (let k: number = 0; k < inStride; ++k) {
          const w: number = weights[weightStart + inOff + k]!;
          if (w <= 0) continue;
          const joint: AutoMovieSkinJoint = palette[boneIndices[boneStart +
            inOff +
            k]!]!;
          accumulated.set(joint, (accumulated.get(joint) ?? 0) + w);
        }
      }
    }
    const pOff: number = 3 * v;
    point[0] = positions[pOff]!;
    point[1] = positions[pOff + 1]!;
    point[2] = positions[pOff + 2]!;
    props.share(point, accumulated);
    projectHumanSkinWeights(accumulated, largest, slots);
    const binding = packHumanSkinWeights(
      accumulated,
      slots,
      "hips",
      swapSkinJointSide,
    );
    for (let k: number = 0; k < slots; ++k) {
      const index: number | undefined = paletteIndex.get(binding.joints[k]!);
      if (index === undefined)
        throw new Error(
          `shareHumanBodySkinWeights: "${binding.joints[k]}" is not in the palette`,
        );
      outBoneIndices[outOff + k] = index;
      outWeights[outOff + k] = binding.weights[k]!;
    }
  }
  outWeights.length = length;
  outBoneIndices.length = length;
}
