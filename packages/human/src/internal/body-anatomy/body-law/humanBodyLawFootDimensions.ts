import type {
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyLawFeet } from "./humanBodyLawFeet";
import { humanBodyLawStatureOf } from "./humanBodyLawStatureOf";
import { humanBodyLawTapes } from "./humanBodyLawTapes";

/**
 * Resolve the same foot dimensions as construction, in world millimetres,
 * without generating skin.
 */
export function humanBodyLawFootDimensions(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanFootConstruction.IInputs {
  return humanBodyLawFeet(
    params,
    humanBodyLawTapes(params, humanBodyLawStatureOf(params)),
  );
}
