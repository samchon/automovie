import type { IAutoMovieHumanDigitProfile, IAutoMovieHumanNailPlate } from "@automovie/interface";

import { plateOf } from "./plateOf";

export function nail(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.INailResult {
  const plate: IAutoMovieHumanNailPlate.ISize = plateOf(input);

  return {
    root: input.cap - plate.length,
    edge: input.cap,
    width: plate.width,
  };
}
