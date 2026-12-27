import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

/**
 * Split the mouth's lining between the head and the jaw.
 *
 * The teeth's contact line separates the mucosa of the two jaws. The lower gum
 * goes to the jaw, and the mouth's floor takes the jaw's share at its depth
 * (`prepareHumanMouthLiningBinding`). The free lining is filled afterwards
 * (`fillHumanMouthLining`).
 *
 * @param input The skin and its packed rows, each lining row on the head alone,
 *   with the palette slots of the head and the jaw.
 * @returns Private face rows, the larger share first, and the free nodes for
 *   the harmonic solve. Keep the cached body rows independent of lip height.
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
  boneIndices: readonly number[];
  weights: readonly number[];
}): { boneIndices: number[]; weights: number[]; free: Uint8Array | null } {
  const { positions, coordinates, owners, head, jaw } = input;
  const boneIndices: number[] = input.boneIndices.slice();
  const weights: number[] = input.weights.slice();
  let free: Uint8Array | null = null;
  const ownerMask: Uint8Array = new Uint8Array(owners.length);
  let hasLiningOwner: boolean = false;
  for (let i: number = 0; i < owners.length; ++i) {
    if (HUMAN_MOUTH_LINING_OWNERS.has(owners[i]!)) {
      ownerMask[i] = 1;
      hasLiningOwner = true;
    }
  }
  if (!hasLiningOwner) return { boneIndices, weights, free };
  const binding: ReturnType<typeof prepareHumanMouthLiningBinding> =
    prepareHumanMouthLiningBinding(input.mouth);
  const count: number = positions.length / 3;
  const stride: number = count === 0 ? 0 : boneIndices.length / count;
  for (let v: number = 0; v < count; ++v) {
    const at: number = 3 * v;
    if (ownerMask[coordinates[at]!] !== 1) continue;
    const { share, bound } = binding([
      positions[at]! * 1000,
      positions[at + 1]! * 1000,
      positions[at + 2]! * 1000,
    ]);
    if (!bound) {
      free ??= new Uint8Array(count);
      free[v] = 1;
    }
    if (share === 0) continue;
    const row: number = stride * v;
    const major: boolean = share >= 0.5;
    boneIndices[row] = major ? jaw : head;
    weights[row] = major ? share : 1 - share;
    boneIndices[row + 1] = major ? head : jaw;
    weights[row + 1] = major ? 1 - share : share;
  }
  return { boneIndices, weights, free };
}
