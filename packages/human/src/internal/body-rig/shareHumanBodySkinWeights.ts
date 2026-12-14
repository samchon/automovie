import type { AutoMovieSkinJoint } from "@automovie/interface";

import { packHumanSkinWeights } from "../skin-rig/packHumanSkinWeights";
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
 * `denseRows` is supplied by body weight transfer and inpainting, each
 * transferred vertex keeps its full un-truncated row through helper sharing
 * before the single final slot projection.
 */
export function shareHumanBodySkinWeights(props: {
  positions: ArrayLike<number>;
  coincident: Int32Array;
  palette: readonly AutoMovieSkinJoint[];
  paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>;
  boneIndices: number[];
  weights: number[];
  share: IHumanBodyRig["share"];
  denseRows?: ReadonlyMap<number, ReadonlyMap<AutoMovieSkinJoint, number>>;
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
  } = props;
  const count: number = positions.length / 3;
  const inStride: number = count === 0 ? 4 : boneIndices.length / count;
  const slots: 4 | 8 = props.slots ?? 4;
  const outBoneIndices: number[] = props.outBoneIndices ?? boneIndices;
  const outWeights: number[] = props.outWeights ?? weights;
  const accumulated: Map<AutoMovieSkinJoint, number> = new Map();
  const largest: Float64Array = new Float64Array(slots + 1);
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
        const w: number = weights[inOff + k]!;
        if (w <= 0) continue;
        const joint: AutoMovieSkinJoint = palette[boneIndices[inOff + k]!]!;
        accumulated.set(joint, (accumulated.get(joint) ?? 0) + w);
      }
    }
    props.share(
      [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!],
      accumulated,
    );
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
}
