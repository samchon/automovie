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
  const { network, joints, swings, turns, moved, corners, shares } =
    correctives;
  const template: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  if (!sameCorrectiveNetwork(network, template.network))
    throw new Error("A stored skin needs the package's corrective network.");
  if (corners.length !== 3 * moved.length || shares.length !== corners.length)
    throw new Error("Prepared skin correctives do not match the body.");
  const triangleOf: Map<string, number> = new Map();
  for (let t: number = 0; 3 * t < template.indices.length; ++t)
    triangleOf.set(template.indices.slice(3 * t, 3 * t + 3).join(), t);
  const movedBits: Uint8Array = new Uint8Array(Math.ceil(vertexCount / 8));
  const triangles: Uint16Array = new Uint16Array(moved.length);
  const cornerShares: Uint16Array = new Uint16Array(3 * moved.length);
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount ||
        (i > 0 && v <= moved[i - 1]!))
      throw new Error("Prepared skin correctives do not match the body.");
    movedBits[v >> 3] = movedBits[v >> 3]! | (1 << (v & 7));
    const triangle: number | undefined = triangleOf.get(
      `${corners[3 * i]!},${corners[3 * i + 1]!},${corners[3 * i + 2]!}`,
    );
    if (triangle === undefined)
      throw new Error("A moved vertex lies on no triangle of the template.");
    triangles[i] = triangle;
    let total: number = 0;
    for (let k: number = 3 * i; k < 3 * i + 3; ++k) {
      const share: number = shares[k]!;
      const units: number = Math.round(65_535 * share);
      if (share < 0 || share > 1 || Math.fround(units / 65_535) !== share)
        throw new Error("A corrective share is not at storage precision.");
      cornerShares[k] = units;
      total += units;
    }
    if (total === 0 || total > 65_535)
      throw new Error("Prepared skin correctives leave the template.");
  }
  return {
    joints,
    swings,
    turns,
    movedBits,
    triangles,
    cornerShares,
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
