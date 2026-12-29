import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { layHumanHairDye } from "./layHumanHairDye";
import { pickHumanHairPigment } from "./pickHumanHairPigment";

/**
 * Colour of one hair over the colour that its material shows.
 *
 * @param key Stream state of the hair.
 * @param blend Colours of the hairs, null where they are all alike.
 * @param along Place on the hair, from zero at the root to one.
 */
export function dyeHumanHair(
  key: number,
  blend: IHumanHairBlend | null,
  along: number,
): AutoMovieVector3Tuple {
  if (blend === null) return [1, 1, 1];
  return layHumanHairDye(pickHumanHairPigment(key, blend), blend.dye, along);
}
