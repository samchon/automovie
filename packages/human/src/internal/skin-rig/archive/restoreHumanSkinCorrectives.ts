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
  const {
    joints, swings, turns, movedBits, triangles, cornerShares, reflectedTriangles, reflectedShares,
  } = stored;
  const { network, indices }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  const count: number = triangles.length;
  if (
    movedBits.length !== Math.ceil(vertexCount / 8) ||
    cornerShares.length !== 3 * count ||
    (reflectedTriangles?.length ?? count) !== count ||
    reflectedShares?.length !== (reflectedTriangles && 3 * count)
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
  const own: IAutoMovieMeshSkinCorrectives.IPlaces = expand(triangles, cornerShares);
  const reflection = reflectedTriangles && reflectedShares && expand(reflectedTriangles, reflectedShares);
  for (let i: number = 0; i < 3 * count; i += 3)
    if (
      own.shares[i]! + own.shares[i + 1]! + own.shares[i + 2]! === 0 &&
      !(reflection && reflection.shares[i]! + reflection.shares[i + 1]! + reflection.shares[i + 2]! > 0)
    )
      throw new Error("Prepared skin correctives leave the template.");
  return {
    network,
    joints,
    swings,
    turns,
    moved,
    ...own,
    ...(reflection === undefined ? {} : { reflection }),
  };

  /** Places on the template from their triangles and whole shares. */
  function expand(triangles: Uint16Array, units: Uint16Array): IAutoMovieMeshSkinCorrectives.IPlaces {
    const corners: Uint16Array = new Uint16Array(3 * count);
    const shares: Float32Array = new Float32Array(3 * count);
    for (let i: number = 0; i < count; ++i) {
      const triangle: number = 3 * triangles[i]!;
      const at: number = 3 * i;
      if (triangle >= indices.length || units[at]! + units[at + 1]! + units[at + 2]! > 65_535)
        throw new Error("Prepared skin correctives leave the template.");
      for (let k: number = 0; k < 3; ++k) {
        corners[at + k] = indices[triangle + k]!;
        shares[at + k] = units[at + k]! / 65_535;
      }
    }
    return { corners, shares };
  }
}
