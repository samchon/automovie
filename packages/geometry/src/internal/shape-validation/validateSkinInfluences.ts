import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";
import { SKIN_WEIGHT_STEP } from "./SKIN_WEIGHT_STEP";
import { validateBufferLength } from "./validateBufferLength";

/**
 * Require `slotCount` joint references and weights per vertex, each reference
 * an integer index into a palette of `jointCount` joints, each weight in
 * `[0,1]` and each vertex's weights summing to one within `SKIN_WEIGHT_STEP` for
 * each nonzero weight.
 *
 * A skin over a skeleton and one over parts share this packing; each owner checks
 * what its joints name.
 *
 * Zero-valued influences still require valid joint references; a vertex whose
 * weights are short is diagnosed by length and left out of the sum check.
 */
export function validateSkinInfluences(
  influences: {
    boneIndices: number[] | Uint16Array;
    weights: number[] | Float32Array;
  },
  jointCount: number,
  vertexCount: number,
  path: string,
  collector: IViolationAppendRangeSink,
  slotCount: number = 4,
): void {
  const expected: number = vertexCount * slotCount;
  validateBufferLength(
    influences.boneIndices,
    expected,
    `${path}.boneIndices`,
    `boneIndices must contain ${slotCount} joint references per position vertex`,
    collector,
  );
  validateBufferLength(
    influences.weights,
    expected,
    `${path}.weights`,
    `weights must contain ${slotCount} influence values per position vertex`,
    collector,
  );

  for (let i: number = 0; i < influences.boneIndices.length; ++i) {
    const index: number = influences.boneIndices[i]!;
    const valid: boolean =
      Number.isInteger(index) && index >= 0 && index < jointCount;
    if (!valid)
      collector.push(
        "range",
        `${path}.boneIndices[${i}]`,
        `bone index must be an integer skin joint reference in [0, ${jointCount - 1}], but was ${index}`,
        index,
      );
  }

  for (let i: number = 0; i < influences.weights.length; ++i) {
    const weight: number = influences.weights[i]!;
    if (weight >= 0 && weight <= 1) continue;
    collector.range(`${path}.weights[${i}]`, weight, 0, 1, "weight");
  }

  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const offset: number = vertex * slotCount;
    // A vertex whose weights are short is diagnosed by length, not here.
    if (offset + slotCount > influences.weights.length) continue;
    let sum: number = 0;
    let stored: number = 0;
    for (let k: number = 0; k < slotCount; ++k) {
      const weight: number = influences.weights[offset + k]!;
      sum += weight;
      if (weight !== 0) ++stored;
    }
    if (Math.abs(sum - 1) > stored * SKIN_WEIGHT_STEP)
      collector.push(
        "range",
        `${path}.weights[${offset}]`,
        `vertex ${vertex} skin weights must sum to 1, but summed to ${sum}`,
        sum,
      );
  }
}
