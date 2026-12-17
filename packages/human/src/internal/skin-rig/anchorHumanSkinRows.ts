import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";

/**
 * Bind the surfaces that sit on the skull to the head and leave every other
 * row empty for the body weight transfer.
 *
 * The ears, the nose, the lids, the eye sockets and the mouth's lining have
 * no homologue in the transfer's template. The lining follows the two jaws
 * once the transfer is packed (`splitHumanMouthLining`).
 *
 * @param input The skin's owners and seams, and the head's palette slot. Each
 *   vertex of `coincident` names its first seam copy, and one anchored copy
 *   anchors them all.
 * @returns Four palette slots and four weights per vertex. An empty row has
 *   four zero weights.
 */
export function anchorHumanSkinRows(input: {
  owners: readonly string[];
  /** `[owner, station, phase]` per vertex. */
  coordinates: ArrayLike<number>;
  coincident: Int32Array;
  head: number;
}): { boneIndices: number[]; weights: number[] } {
  const { owners, coordinates, coincident, head } = input;
  const skull: boolean[] = owners.map((owner: string): boolean => {
    const low: string = owner.toLowerCase();
    return (
      HUMAN_MOUTH_LINING_OWNERS.has(owner) ||
      SKULL_SURFACES.some((name: string): boolean => low.includes(name))
    );
  });
  const count: number = coincident.length;
  const anchored: Uint8Array = new Uint8Array(count);
  for (let v: number = 0; v < count; ++v)
    if (skull[coordinates[3 * v]!]) anchored[coincident[v]!] = 1;
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  for (let v: number = 0; v < count; ++v)
    if (anchored[coincident[v]!] === 1) {
      boneIndices[4 * v] = head;
      weights[4 * v] = 1;
    }
  return { boneIndices, weights };
}

const SKULL_SURFACES: readonly string[] = [
  "auricle",
  "nose",
  "nostril",
  "eyelid",
  "eye.pocket",
];
