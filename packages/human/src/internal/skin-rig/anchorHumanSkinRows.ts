import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";

/**
 * Bind the rigid surfaces to their bone and leave every other row empty for the
 * body weight transfer.
 *
 * The ears, the nose, the lids, the eye sockets and the mouth's lining have
 * no homologue in the transfer's template. They sit on the skull. The lining
 * follows the two jaws once the transfer is packed (`splitHumanMouthLining`).
 *
 * A nail plate does not bend. The ligaments of its bed hold it to the last bone
 * of the digit. The toes of the body share one bone, which
 * `registeredToePalette` divides among the digits.
 *
 * @param input The skin's owners and seams, and the palette. Each vertex of
 *   `coincident` names its first seam copy, and one anchored copy anchors them
 *   all.
 * @returns Four palette slots and four weights per vertex. An empty row has
 *   four zero weights.
 */
export function anchorHumanSkinRows(input: {
  owners: readonly string[];
  /** `[owner, station, phase]` per vertex. */
  coordinates: ArrayLike<number>;
  coincident: Int32Array;
  /** Palette slot of each joint. */
  slots: ReadonlyMap<AutoMovieSkinJoint, number>;
}): { boneIndices: number[]; weights: number[] } {
  const { owners, coordinates, coincident, slots } = input;
  const carriers: number[] = owners.map((owner: string): number => {
    const bone: AutoMovieHumanoidBone | null = carrierOf(owner);
    if (bone === null) return -1;
    const slot: number | undefined = slots.get(bone);
    if (slot === undefined)
      throw new RangeError(`The palette has no ${bone} for ${owner}.`);
    return slot;
  });
  const count: number = coincident.length;
  const anchors: Int32Array = new Int32Array(count).fill(-1);
  for (let v: number = 0; v < count; ++v) {
    const slot: number = carriers[coordinates[3 * v]!]!;
    if (slot >= 0) anchors[coincident[v]!] = slot;
  }
  const boneIndices: number[] = new Array<number>(4 * count).fill(0);
  const weights: number[] = new Array<number>(4 * count).fill(0);
  for (let v: number = 0; v < count; ++v) {
    const slot: number = anchors[coincident[v]!]!;
    if (slot < 0) continue;
    boneIndices[4 * v] = slot;
    weights[4 * v] = 1;
  }
  return { boneIndices, weights };
}

/** The bone that carries a rigid surface, or null for a surface that bends. */
function carrierOf(owner: string): AutoMovieHumanoidBone | null {
  const nail: RegExpExecArray | null = /^(?:finger|toe)\.(left|right)\.(\w+)\.nail$/u.exec(
    owner,
  );
  if (nail !== null) {
    const side = nail[1] as "left" | "right";
    const finger: keyof typeof FINGERS = nail[2] as keyof typeof FINGERS;
    return owner.startsWith("toe.")
      ? `${side}Toes`
      : `${side}${FINGERS[finger]}Distal`;
  }
  const low: string = owner.toLowerCase();
  return HUMAN_MOUTH_LINING_OWNERS.has(owner) ||
    SKULL_SURFACES.some((name: string): boolean => low.includes(name)) ? "head" : null;
}

const FINGERS = {
  thumb: "Thumb",
  index: "Index",
  middle: "Middle",
  ring: "Ring",
  pinky: "Little",
} as const;

const SKULL_SURFACES: readonly string[] = [
  "auricle",
  "nose",
  "nostril",
  "eyelid",
  "eye.pocket",
];
