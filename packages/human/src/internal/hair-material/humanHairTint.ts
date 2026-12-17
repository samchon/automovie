import { AutoMovieCoreMath } from "@automovie/core";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
} from "@automovie/interface";

import { HUMAN_HAIR_SWATCHES } from "./HUMAN_HAIR_SWATCHES";

/** Decode one display swatch to owned linear RGB for scalp material or skin paint. */
export function humanHairTint(color: AutoMovieHumanHairColor): IAutoMovieColor {
  return AutoMovieCoreMath.srgbHexToLinearColor(HUMAN_HAIR_SWATCHES[color]);
}
