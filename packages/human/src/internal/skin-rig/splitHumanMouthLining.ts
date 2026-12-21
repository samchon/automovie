import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";

/**
 * Bind the mouth's lining below the occlusal plane to the jaw.
 *
 * The teeth's contact line separates the mucosa of the two jaws. The free
 * lining between them is filled afterwards (`fillHumanMouthLining`).
 *
 * @param input The skin and its packed rows, whose head slots are rewritten,
 *   with the palette slots of the head and the jaw.
 */
export function splitHumanMouthLining(input: {
  /** Vertex positions, metres. */
  positions: ArrayLike<number>;
  /** `[owner, station, phase]` per vertex. */
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  /** The mouth, millimetres. */
  mouth: IAutoMovieHumanOralAnatomy;
  head: number;
  jaw: number;
  boneIndices: number[];
}): void {
  const { positions, coordinates, owners, head, jaw, boneIndices } = input;
  const ownerMask: Uint8Array = new Uint8Array(owners.length);
  let hasLiningOwner: boolean = false;
  for (let i: number = 0; i < owners.length; ++i) {
    if (HUMAN_MOUTH_LINING_OWNERS.has(owners[i]!)) {
      ownerMask[i] = 1;
      hasLiningOwner = true;
    }
  }
  if (!hasLiningOwner) return;
  const height: ReturnType<typeof prepareHumanOcclusalHeight> =
    prepareHumanOcclusalHeight(input.mouth);
  const count: number = positions.length / 3;
  const stride: number = count === 0 ? 0 : boneIndices.length / count;
  for (let v: number = 0; v < count; ++v) {
    const at: number = 3 * v;
    if (ownerMask[coordinates[at]!] !== 1) continue;
    const x: number = positions[at]! * 1000;
    const z: number = Math.abs(positions[at + 2]! * 1000);
    if (positions[at + 1]! * 1000 >= height(x, z)) continue;
    for (let k: number = stride * v; k < stride * (v + 1); ++k)
      if (boneIndices[k] === head) boneIndices[k] = jaw;
  }
}
