import type { IAutoMovieHumanHeadInputs } from "@automovie/interface";

export function seat(inputs: IAutoMovieHumanHeadInputs): number {
  return inputs.neckBase.cervicaleHeight;
}
