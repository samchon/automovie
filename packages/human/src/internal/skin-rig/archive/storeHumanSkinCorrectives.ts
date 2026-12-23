import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanBodyCorrectiveTemplate } from "../../body-correctives/IHumanBodyCorrectiveTemplate";
import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Reduce a skin's correctives to what the template does not tell.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the binding cannot be restored losslessly.
 */
export function storeHumanSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
): IHumanStoredSkinCorrectives {
  const { network, joints, swings, turns, scales, carriers, moved, places, reflection, folds } =
    correctives;
  const template: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  if (!sameCorrectiveNetwork(network, template.network))
    throw new Error("A stored skin needs the package's corrective network.");
  const { starts, columns, values }: IAutoMovieMeshSkinCorrectives.IRows =
    places;
  const count: number = moved.length;
  const listed: number = starts.length - 1;
  if (
    listed < count ||
    starts[0] !== 0 ||
    starts[listed] !== columns.length ||
    values.length !== columns.length ||
    (reflection !== undefined && reflection.length !== count)
  )
    throw new Error("Prepared skin correctives do not match the body.");
  const movedBits: Uint8Array = new Uint8Array(Math.ceil(vertexCount / 8));
  for (let i: number = 0; i < count; ++i) {
    const v: number = moved[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount ||
        (i > 0 && v <= moved[i - 1]!))
      throw new Error("Prepared skin correctives do not match the body.");
    movedBits[v >> 3] = movedBits[v >> 3]! | (1 << (v & 7));
  }
  const followedLengths: Uint8Array = new Uint8Array(listed);
  const followedShares: Uint16Array = new Uint16Array(columns.length);
  for (let i: number = 0; i < listed; ++i) {
    const length: number = starts[i + 1]! - starts[i]!;
    if (length < 0 || length > 255)
      throw new Error("A moved vertex follows too many template vertices.");
    followedLengths[i] = length;
    let total: number = 0;
    for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
      const share: number = values[k]!;
      const units: number = Math.round(65_535 * share);
      if (share <= 0 || share > 1 || Math.fround(units / 65_535) !== share)
        throw new Error("A corrective share is not at storage precision.");
      if (columns[k]! >= network.vertices)
        throw new Error("Prepared skin correctives leave the template.");
      followedShares[k] = units;
      total += units;
    }
    if (total > 65_535)
      throw new Error("Prepared skin correctives leave the template.");
  }
  // A moved vertex takes something from the template, by itself or by its
  // reflection.
  for (let i: number = 0; i < count; ++i) {
    const other: number = reflection?.[i] ?? i;
    if (!Number.isInteger(other) || other < 0 || other >= listed)
      throw new Error("Prepared skin correctives do not match the body.");
    if (followedLengths[i] === 0 && followedLengths[other] === 0)
      throw new Error("Prepared skin correctives leave the template.");
  }
  return {
    joints,
    swings,
    turns,
    ...(scales === undefined ? {} : { scales }),
    carriers,
    ...(folds === undefined ? {} : { folds }),
    movedBits,
    followedLengths,
    followedVertices: Uint16Array.from(columns),
    followedShares,
    ...(reflection === undefined
      ? {}
      : { reflectedRows: Uint32Array.from(reflection) }),
  };
}

function sameArray(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

function sameSparse(
  a: IAutoMovieMeshSkinCorrectives.INetwork["hidden"],
  b: IAutoMovieMeshSkinCorrectives.INetwork["hidden"],
): boolean {
  return (
    sameArray(a.starts, b.starts) &&
    sameArray(a.columns, b.columns) &&
    sameArray(a.values, b.values)
  );
}

function sameCorrectiveNetwork(
  a: IAutoMovieMeshSkinCorrectives.INetwork,
  b: IAutoMovieMeshSkinCorrectives.INetwork,
): boolean {
  if (a === b) return true;
  return (
    a.vertices === b.vertices &&
    sameSparse(a.hidden, b.hidden) &&
    sameSparse(a.output, b.output) &&
    sameSparse(a.blend, b.blend)
  );
}
