import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanBodyCorrectiveTemplate } from "../../body-correctives/IHumanBodyCorrectiveTemplate";
import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Rebuild a skin's correctives on the package's network, as
 * `storeHumanSkinCorrectives` reduced them.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the stored tables disagree or leave the template.
 */
export function restoreHumanSkinCorrectives(
  stored: IHumanStoredSkinCorrectives,
  vertexCount: number,
): IAutoMovieMeshSkinCorrectives {
  const { joints, swings, turns, movedBits, triangles, cornerShares } =
    stored;
  const { network, indices }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  const count: number = triangles.length;
  if (
    movedBits.length !== Math.ceil(vertexCount / 8) ||
    cornerShares.length !== 2 * count
  )
    throw new Error("Prepared skin correctives do not match the body.");
  const moved: Uint32Array = new Uint32Array(count);
  let at: number = 0;
  for (let v: number = 0; v < vertexCount; ++v)
    if (((movedBits[v >> 3]! >> (v & 7)) & 1) === 1) {
      if (at < count) moved[at] = v;
      ++at;
    }
  if (at !== count)
    throw new Error("Prepared skin correctives do not match the body.");
  const corners: Uint16Array = new Uint16Array(3 * count);
  const shares: Float32Array = new Float32Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const triangle: number = 3 * triangles[i]!;
    const second: number = cornerShares[2 * i]!;
    const third: number = cornerShares[2 * i + 1]!;
    if (triangle >= indices.length || second + third > 65_535)
      throw new Error("Prepared skin correctives leave the template.");
    for (let k: number = 0; k < 3; ++k)
      corners[3 * i + k] = indices[triangle + k]!;
    shares[3 * i] = (65_535 - second - third) / 65_535;
    shares[3 * i + 1] = second / 65_535;
    shares[3 * i + 2] = third / 65_535;
  }
  return {
    network,
    joints,
    swings,
    turns,
    moved,
    corners,
    shares,
  };
}
