import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanBodyCorrectiveTemplate } from "../../body-correctives/IHumanBodyCorrectiveTemplate";
import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import type { IHumanStoredSkinCorrectives } from "./IHumanStoredSkinCorrectives";

/**
 * Reduce a skin's correctives to what the template does not tell.
 *
 * @param vertexCount The skin's vertices.
 * @throws {Error} If the skin is bound to another network.
 */
export function storeHumanSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  vertexCount: number,
): IHumanStoredSkinCorrectives {
  const { network, joints, swings, turns, moved, corners, shares } =
    correctives;
  const template: IHumanBodyCorrectiveTemplate =
    readHumanBodyCorrectiveTemplate();
  if (network !== template.network)
    throw new Error("A stored skin needs the package's corrective network.");
  const triangleOf: Map<string, number> = new Map();
  for (let t: number = 0; 3 * t < template.indices.length; ++t)
    triangleOf.set(template.indices.slice(3 * t, 3 * t + 3).join(), t);
  const movedBits: Uint8Array = new Uint8Array(Math.ceil(vertexCount / 8));
  const triangles: Uint16Array = new Uint16Array(moved.length);
  const cornerShares: Uint16Array = new Uint16Array(2 * moved.length);
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    movedBits[v >> 3] = movedBits[v >> 3]! | (1 << (v & 7));
    const triangle: number | undefined = triangleOf.get(
      `${corners[3 * i]!},${corners[3 * i + 1]!},${corners[3 * i + 2]!}`,
    );
    if (triangle === undefined)
      throw new Error("A moved vertex lies on no triangle of the template.");
    triangles[i] = triangle;
    for (let k: number = 0; k < 2; ++k)
      cornerShares[2 * i + k] = Math.round(65_535 * shares[3 * i + k + 1]!);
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
