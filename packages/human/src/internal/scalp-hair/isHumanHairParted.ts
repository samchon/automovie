import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import { reachHumanHair } from "./reachHumanHair";

/**
 * Tell whether a named cut falls from a part: a bob, or a crop too long to lie
 * where it is combed.
 *
 * @param hair Authored hair.
 */
export function isHumanHairParted(hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "curl">): boolean {
  return hair.style === "bob" ||
    hair.style === "crop" && reachHumanHair(hair.length / 1000, HUMAN_HAIR_HELICES[hair.curl]!) > FALLING;
}

/** Longest hair that lies as combed, 22 + 11 + 10 + 4 mm of HumanGenProc's profile 4, metres. */
const FALLING: number = 0.047;
