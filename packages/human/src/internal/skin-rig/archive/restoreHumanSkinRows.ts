import type { IHumanStoredSkinRows } from "./IHumanStoredSkinRows";

/**
 * Pad stored rows back to the skin's stride, as `storeHumanSkinRows` cut them.
 *
 * @param vertexCount The skin's vertices.
 * @param stride Influences per vertex.
 * @throws {Error} If the rows do not fill the skin.
 */
export function restoreHumanSkinRows(
  { rowLengths, boneIndices, weights }: IHumanStoredSkinRows,
  vertexCount: number,
  stride: number,
): Pick<IHumanStoredSkinRows, "boneIndices" | "weights"> {
  let total: number = 0;
  for (let v: number = 0; v < rowLengths.length; ++v) {
    if (rowLengths[v]! < 1 || rowLengths[v]! > stride)
      throw new Error("Prepared skin influences do not match the body.");
    total += rowLengths[v]!;
  }
  if (
    rowLengths.length !== vertexCount ||
    boneIndices.length !== total ||
    weights.length !== total
  )
    throw new Error("Prepared skin influences do not match the body.");
  const paddedIndices: Uint16Array = new Uint16Array(stride * vertexCount);
  const paddedWeights: Float32Array = new Float32Array(stride * vertexCount);
  let next: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const at: number = stride * v;
    paddedIndices.fill(boneIndices[next]!, at, at + stride);
    for (let k: number = 0; k < rowLengths[v]!; ++k, ++next) {
      paddedIndices[at + k] = boneIndices[next]!;
      paddedWeights[at + k] = weights[next]!;
    }
  }
  return { boneIndices: paddedIndices, weights: paddedWeights };
}
