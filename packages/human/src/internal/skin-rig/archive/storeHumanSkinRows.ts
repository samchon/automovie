import type { IHumanStoredSkinRows } from "./IHumanStoredSkinRows";

/**
 * Store a skin's influences by sparse rows, without each row's padding.
 *
 * NVIDIA SOMA-X (Apache-2.0) keeps its rig's weights compressed as well. A row here tells
 * its length in place of its offset. Its padding repeats the first joint at no weight, as
 * `packHumanSkinSlotWeights` writes it.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the weights kept in sparse
 * rows
 * @param stride Influences per vertex.
 */
export function storeHumanSkinRows(
  boneIndices: ArrayLike<number>,
  weights: ArrayLike<number>,
  stride: number,
): IHumanStoredSkinRows {
  const rowLengths: Uint8Array = new Uint8Array(weights.length / stride);
  let total: number = 0;
  for (let v: number = 0; v < rowLengths.length; ++v) {
    const at: number = stride * v;
    let length: number = stride;
    while (
      length > 1 &&
      weights[at + length - 1] === 0 &&
      boneIndices[at + length - 1] === boneIndices[at]
    )
      --length;
    rowLengths[v] = length;
    total += length;
  }
  const keptIndices: Uint16Array = new Uint16Array(total);
  const keptWeights: Float32Array = new Float32Array(total);
  let next: number = 0;
  for (let v: number = 0; v < rowLengths.length; ++v)
    for (let k: number = 0; k < rowLengths[v]!; ++k, ++next) {
      keptIndices[next] = boneIndices[stride * v + k]!;
      keptWeights[next] = weights[stride * v + k]!;
    }
  return { rowLengths, boneIndices: keptIndices, weights: keptWeights };
}
