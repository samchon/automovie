import type { ICollapseGltfSkinWeightsInput } from "./ICollapseGltfSkinWeightsInput";
import type { ICollapseGltfSkinWeightsResult } from "./ICollapseGltfSkinWeightsResult";

/**
 * Losslessly fold deformation-rig helper joint weights onto their owning base
 * control bones before top-k influence truncation and partition-of-unity
 * renormalization for reduced-skeleton glTF/VRM export.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/shape/gnm_deformation_rig.py:451-557`, `DeformationRig.collapsed_skinning_weights`,
 * Apache-2.0). When the rig has no helper joints (`D === J`) and the input
 * already fits `maxInfluences`, the original typed arrays are returned directly
 * without copying.
 */
export function collapseGltfSkinWeights(
  input: ICollapseGltfSkinWeightsInput,
): ICollapseGltfSkinWeightsResult {
  const {
    controlJointCount,
    controlJointIndices,
    vertexCount,
    jointIndices,
    jointWeights,
    stride,
    maxInfluences,
  } = input;
  const deformationJointCount: number = controlJointIndices.length;
  const targetStride: number = maxInfluences ?? stride;
  if (
    !Number.isSafeInteger(controlJointCount) ||
    controlJointCount <= 0 ||
    controlJointCount > deformationJointCount
  )
    throw new RangeError(
      "controlJointCount must be a positive integer not exceeding controlJointIndices.length.",
    );
  if (
    !Number.isSafeInteger(vertexCount) ||
    vertexCount < 0 ||
    !Number.isSafeInteger(stride) ||
    stride <= 0 ||
    !Number.isSafeInteger(targetStride) ||
    targetStride <= 0
  )
    throw new RangeError("vertexCount, stride, and maxInfluences must be valid integers.");
  if (
    jointIndices.length !== vertexCount * stride ||
    jointWeights.length !== vertexCount * stride
  )
    throw new RangeError("jointIndices and jointWeights lengths must equal vertexCount * stride.");
  for (let j: number = 0; j < controlJointCount; ++j) {
    if (controlJointIndices[j] !== j)
      throw new RangeError(
        `Leading control joint ${j} must map to itself, got ${controlJointIndices[j]}.`,
      );
  }
  for (let d: number = controlJointCount; d < deformationJointCount; ++d) {
    const owner: number = controlJointIndices[d]!;
    if (owner < 0 || owner >= controlJointCount)
      throw new RangeError(
        `Helper joint ${d} maps outside [0, ${controlJointCount - 1}]: ${owner}.`,
      );
  }

  // Zero-copy fast path matching GNM's `if not self.has_helper_joints: return self.skinning_weights`.
  if (
    deformationJointCount === controlJointCount &&
    stride <= targetStride
  ) {
    return {
      jointIndices,
      jointWeights,
      stride,
      collapsed: false,
      maxDiscardedWeight: 0,
    };
  }

  const outIndices: Uint16Array = new Uint16Array(vertexCount * targetStride);
  const outWeights: Float64Array = new Float64Array(vertexCount * targetStride);
  const mergedJoints: Int32Array = new Int32Array(stride);
  const mergedWeights: Float64Array = new Float64Array(stride);
  let maxDiscardedWeight: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    const base: number = v * stride;
    let uniqueCount: number = 0;

    // 1. Fold every helper joint d >= J onto controlJointIndices[d] in binary64.
    for (let s: number = 0; s < stride; ++s) {
      const weight: number = jointWeights[base + s]!;
      if (weight <= 0) continue;
      const deformJoint: number = jointIndices[base + s]!;
      if (deformJoint < 0 || deformJoint >= deformationJointCount)
        throw new RangeError(
          `Vertex ${v} slot ${s} references out-of-range joint ${deformJoint}.`,
        );
      const controlJoint: number = controlJointIndices[deformJoint]!;
      let slot: number = 0;
      while (slot < uniqueCount && mergedJoints[slot] !== controlJoint) ++slot;
      if (slot === uniqueCount) {
        mergedJoints[uniqueCount] = controlJoint;
        mergedWeights[uniqueCount] = weight;
        ++uniqueCount;
      } else {
        mergedWeights[slot] = mergedWeights[slot]! + weight;
      }
    }

    // 2. Sort descending by weight with deterministic ascending-joint tie break.
    for (let i: number = 1; i < uniqueCount; ++i) {
      const jId: number = mergedJoints[i]!;
      const jW: number = mergedWeights[i]!;
      let k: number = i;
      while (k > 0) {
        const prevWeight: number = mergedWeights[k - 1]!;
        const prevJoint: number = mergedJoints[k - 1]!;
        if (prevWeight > jW || (prevWeight === jW && prevJoint <= jId)) break;
        mergedJoints[k] = prevJoint;
        mergedWeights[k] = prevWeight;
        --k;
      }
      mergedJoints[k] = jId;
      mergedWeights[k] = jW;
    }

    // 3. Truncate to targetStride and renormalize partition of unity in binary64.
    const kept: number = Math.min(uniqueCount, targetStride);
    let keptSum: number = 0;
    for (let i: number = 0; i < kept; ++i) keptSum += mergedWeights[i]!;
    let discarded: number = 0;
    for (let i: number = kept; i < uniqueCount; ++i)
      discarded += mergedWeights[i]!;
    if (discarded > maxDiscardedWeight) maxDiscardedWeight = discarded;

    const outBase: number = v * targetStride;
    if (keptSum > 0) {
      for (let i: number = 0; i < kept; ++i) {
        outIndices[outBase + i] = mergedJoints[i]!;
        outWeights[outBase + i] = mergedWeights[i]! / keptSum;
      }
    }
  }

  return {
    jointIndices: outIndices,
    jointWeights: outWeights,
    stride: targetStride,
    collapsed: true,
    maxDiscardedWeight,
  };
}
