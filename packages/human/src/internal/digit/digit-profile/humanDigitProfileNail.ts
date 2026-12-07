import type {
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { humanDigitProfilePlateOf } from "./humanDigitProfilePlateOf";

/**
 * The nail plate's window along the line: its root, its free edge at the
 * cap's start, and its width, the window the skin's nail part takes on the
 * digit's chain.
 *
 * @param input The digit's base and loci.
 */
export function humanDigitProfileNail(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.INailResult {
  const plate: IAutoMovieHumanNailPlate.ISize = humanDigitProfilePlateOf(input);

  return {
    root: input.cap - plate.length,
    edge: input.cap,
    width: plate.width,
  };
}
