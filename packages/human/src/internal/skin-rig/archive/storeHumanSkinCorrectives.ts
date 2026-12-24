import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Reduce the vertices that a skin's folds move to one bit each.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the list cannot be restored losslessly.
 */
export function storeHumanSkinCorrectives(
  { moved, folds }: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
): IHumanStoredSkinCorrectives {
  const movedBits: Uint8Array = new Uint8Array(Math.ceil(vertexCount / 8));
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount ||
        (i > 0 && v <= moved[i - 1]!))
      throw new Error("Prepared skin correctives do not match the body.");
    movedBits[v >> 3] = movedBits[v >> 3]! | (1 << (v & 7));
  }
  return { folds, movedBits };
}
