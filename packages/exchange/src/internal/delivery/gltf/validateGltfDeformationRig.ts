import type { IGltfDeformationRig } from "./IGltfDeformationRig";
import type { IGltfDeformationRigValidation } from "./IGltfDeformationRigValidation";

const NO_TWIST_DRIVER: number = -1;

/**
 * Validate a five-array deformation rig table before glTF/VRM skin export or
 * helper-joint weight collapse.
 *
 * Enforces:
 * 1. Matching length D across jointNames, controlJointIndices,
 *    twistDriverIndices, and twistFractions.
 * 2. Leading control joint prefix `controlJointIndices[0..J-1] === [0..J-1]`
 *    followed by helper indices strictly in `[0, J)`.
 * 3. Every `twistDriverIndices[d]` is either `-1` (`NO_TWIST_DRIVER`) or in
 *    `[0, J)`, and an identity rig (`D === J`) carries no active twist drivers.
 * 4. Every `twistFractions[d]` survives binary32 conversion without overflow.
 * 5. Vertex skinning buffers have exact length `vertexCount * stride` and valid
 *    non-negative joint indices `< D`.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/shape/gnm_deformation_rig.py:254-334,412-449`, `DeformationRig`,
 * Apache-2.0).
 */
export function validateGltfDeformationRig(
  rig: IGltfDeformationRig,
): IGltfDeformationRigValidation {
  const {
    jointNames,
    controlJointIndices,
    twistDriverIndices,
    twistFractions,
    vertexCount,
    stride,
    jointIndices,
    jointWeights,
  } = rig;

  const deformationJointCount: number = jointNames.length;
  if (controlJointIndices.length !== deformationJointCount)
    throw new RangeError(
      `controlJointIndices length ${controlJointIndices.length} does not match jointNames length ${deformationJointCount}.`,
    );
  if (twistDriverIndices.length !== deformationJointCount)
    throw new RangeError(
      `twistDriverIndices length ${twistDriverIndices.length} does not match jointNames length ${deformationJointCount}.`,
    );
  if (twistFractions.length !== deformationJointCount)
    throw new RangeError(
      `twistFractions length ${twistFractions.length} does not match jointNames length ${deformationJointCount}.`,
    );

  let controlJointCount: number = 0;
  while (
    controlJointCount < deformationJointCount &&
    controlJointIndices[controlJointCount] === controlJointCount
  ) {
    ++controlJointCount;
  }

  for (let d: number = controlJointCount; d < deformationJointCount; ++d) {
    const owner: number = controlJointIndices[d]!;
    if (
      !Number.isInteger(owner) ||
      owner < 0 ||
      owner >= controlJointCount
    )
      throw new RangeError(
        `controlJointIndices[${d}] = ${owner} must index a leading control joint in [0, ${controlJointCount}).`,
      );
  }

  const hasHelperJoints: boolean = deformationJointCount > controlJointCount;
  for (let d: number = 0; d < deformationJointCount; ++d) {
    const driver: number = twistDriverIndices[d]!;
    if (
      !Number.isInteger(driver) ||
      (driver !== NO_TWIST_DRIVER &&
        (driver < 0 || driver >= controlJointCount))
    )
      throw new RangeError(
        `twistDriverIndices[${d}] = ${driver} must be -1 or in [0, ${controlJointCount}).`,
      );
    if (!hasHelperJoints && driver !== NO_TWIST_DRIVER)
      throw new RangeError(
        `Identity deformation rig (D === J === ${controlJointCount}) cannot carry active twist driver ${driver} at joint ${d}.`,
      );
    // Reject twist fractions that overflow binary32 representation.
    if (Math.abs(Math.fround(twistFractions[d]!)) === Infinity)
      throw new RangeError(
        `twistFractions[${d}] = ${twistFractions[d]!} overflows binary32.`,
      );
  }

  if (!Number.isInteger(vertexCount) || vertexCount < 0)
    throw new RangeError(`vertexCount must be a non-negative integer, got ${vertexCount}.`);
  if (!Number.isInteger(stride) || stride < 1)
    throw new RangeError(`stride must be a positive integer, got ${stride}.`);
  const expectedEntries: number = vertexCount * stride;
  if (jointIndices.length !== expectedEntries)
    throw new RangeError(
      `jointIndices length ${jointIndices.length} does not match vertexCount * stride (${expectedEntries}).`,
    );
  if (jointWeights.length !== expectedEntries)
    throw new RangeError(
      `jointWeights length ${jointWeights.length} does not match vertexCount * stride (${expectedEntries}).`,
    );
  for (let i: number = 0; i < expectedEntries; ++i) {
    const weight: number = jointWeights[i]!;
    if (weight <= 0) continue;
    const joint: number = jointIndices[i]!;
    if (!Number.isInteger(joint) || joint < 0 || joint >= deformationJointCount)
      throw new RangeError(
        `jointIndices[${i}] = ${joint} is outside [0, ${deformationJointCount}).`,
      );
  }

  return {
    controlJointCount,
    deformationJointCount,
    hasHelperJoints,
  };
}
