import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { createHumanHairRandom } from "./createHumanHairRandom";

/** The first draw of a hair's independent dye stream, shared from root to tip. */
export function pickHumanHairPigment(key: number, blend: IHumanHairBlend): AutoMovieVector3Tuple {
  return createHumanHairRandom(key ^ DYES).next() >= blend.share ? blend.pigment : blend.white;
}

/** Opens a hair's dye apart from its growth. */
const DYES: number = 0x51ed270b;
