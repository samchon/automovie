import type { IAutoMovieHumanScalpHair } from "@automovie/interface";

import { HUMAN_DEFAULT_HAIR_HELICES } from "./HUMAN_DEFAULT_HAIR_HELICES";
import type { IHumanHairHelix } from "./IHumanHairHelix";

/**
 * Helix of a curl that a word names or that states its own coil, null when straight. No other
 * place turns the word into a helix.
 */
export function resolveHumanHairHelix(
  curl: IAutoMovieHumanScalpHair["curl"],
): IHumanHairHelix | null {
  return typeof curl === "string"
    ? HUMAN_DEFAULT_HAIR_HELICES[curl]
    : { radius: curl.diameterMm / 2000, pitch: curl.pitchMm / 1000 };
}
