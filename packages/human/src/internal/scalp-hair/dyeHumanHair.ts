import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import { createHumanHairRandom } from "./createHumanHairRandom";

/**
 * Colour of one hair over the colour that its material shows.
 *
 * @param key Stream state of the hair.
 * @param blend Pigmented strands of a mixture, null for a single colour.
 */
export function dyeHumanHair(key: number, blend: IHumanHairBlend | null): AutoMovieVector3Tuple {
  if (blend === null) return [1, 1, 1];
  const random: IHumanHairRandom = createHumanHairRandom(key ^ DYES);
  return random.next() >= blend.share ? blend.pigment : [1, 1, 1];
}

/** Opens a hair's dye apart from its growth. */
const DYES: number = 0x51ed270b;
