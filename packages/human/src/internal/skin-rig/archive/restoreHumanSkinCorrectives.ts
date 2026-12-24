import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Restore a skin's folds as `storeHumanSkinCorrectives` reduced them.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the stored bits are not one per vertex.
 */
export function restoreHumanSkinCorrectives(
  { folds, movedBits }: IHumanStoredSkinCorrectives,
  vertexCount: number,
): IAutoMovieMeshSkinCorrectives {
  if (movedBits.length !== Math.ceil(vertexCount / 8))
    throw new Error("Prepared skin correctives do not match the body.");
  const moved: number[] = [];
  for (let v: number = 0; v < 8 * movedBits.length; ++v)
    if (((movedBits[v >> 3]! >> (v & 7)) & 1) === 1) moved.push(v);
  if ((moved.at(-1) ?? 0) >= Math.max(1, vertexCount))
    throw new Error("Prepared skin correctives do not match the body.");
  return { moved: Uint32Array.from(moved), folds };
}
