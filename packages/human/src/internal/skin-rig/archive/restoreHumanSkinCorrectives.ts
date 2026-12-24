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
    joints, swings, turns, scales, carriers, folds, movedBits, followedLengths, followedVertices, followedShares, reflectedRows,
  } = stored;
  const { network }: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  const listed: number = followedLengths.length;
  const starts: Uint32Array = new Uint32Array(listed + 1);
  for (let i: number = 0; i < listed; ++i)
    starts[i + 1] = starts[i]! + followedLengths[i]!;
  // Without reflections every row belongs to a moved vertex.
  const count: number = reflectedRows?.length ?? listed;
  if (
    movedBits.length !== Math.ceil(vertexCount / 8) ||
    followedVertices.length !== starts[listed] ||
    followedShares.length !== starts[listed] ||
    count > listed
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
  const values: Float32Array = new Float32Array(followedShares.length);
  for (let i: number = 0; i < listed; ++i) {
    let total: number = 0;
    for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
      const units: number = followedShares[k]!;
      if (units === 0 || followedVertices[k]! >= network.vertices)
        throw new Error("Prepared skin correctives leave the template.");
      values[k] = units / 65_535;
      total += units;
    }
    if (total > 65_535)
      throw new Error("Prepared skin correctives leave the template.");
  }
  for (let i: number = 0; i < count; ++i) {
    const other: number = reflectedRows?.[i] ?? i;
    if (other >= listed)
      throw new Error("Prepared skin correctives do not match the body.");
    if (followedLengths[i] === 0 && followedLengths[other] === 0)
      throw new Error("Prepared skin correctives leave the template.");
  }
  return {
    network,
    joints,
    swings,
    turns,
    ...(scales === undefined ? {} : { scales }),
    carriers,
    ...(folds === undefined ? {} : { folds }),
    moved,
    places: { starts, columns: Uint32Array.from(followedVertices), values },
    ...(reflectedRows === undefined ? {} : { reflection: reflectedRows }),
  };
}
