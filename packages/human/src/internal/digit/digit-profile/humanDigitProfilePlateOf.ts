import type {
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { humanNailPlateSize } from "../nail-plate/humanNailPlateSize";
import { humanDigitProfilePlateInput } from "./humanDigitProfilePlateInput";

/**
 * The nail plate: its free edge at the cap's start, its root a plate length
 * back. Its size reads only the distal phalanx's length and the section's
 * width; the frame vectors are the plate chart's own axes.
 * Parameter input: The digit's base and loci.
 */
export function humanDigitProfilePlateOf(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanNailPlate.ISize {
  return humanNailPlateSize(humanDigitProfilePlateInput(input));
}
