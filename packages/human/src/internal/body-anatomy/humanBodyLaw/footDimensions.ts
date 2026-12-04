import type { IAutoMovieHumanFootConstruction, IAutoMovieHumanParameters } from "@automovie/interface";

import { statureOf } from "./statureOf";
import { tapes } from "./tapes";
import { feet } from "./feet";

export function footDimensions(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanFootConstruction.IInputs {
  return feet(params, tapes(params, statureOf(params)));
}
