import type { IAutoMovieHumanDigitProfile, IAutoMovieHumanNailPlate } from "@automovie/interface";
import { AutoMovieHumanNailPlate } from "../../../generation/AutoMovieHumanNailPlate";

/*
 * The plate's inputs in its own chart: only the distal phalanx's length and
 * the section's width at the root are read.
 * Parameter input: The digit's base and loci.
 */
export function plateInput(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanNailPlate.IInput {
  const distal: number = input.length - input.joints[1];

  return {
    origin: [0, 0, 0],
    along: [1, 0, 0],
    normal: [0, 0, 1],
    phalanx: distal,
    width:
      2 *
      input.base(
        input.cap - AutoMovieHumanNailPlate.LENGTH_SHARE * distal,
      )[0],
  };
}
