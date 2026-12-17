import type {
  IAutoMovieHumanFootConstruction,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawFeet } from "./humanBodyLawFeet";
import { humanBodyLawTapes } from "./humanBodyLawTapes";

/** Resolve the same foot dimensions as construction, in world millimetres. */
export function humanBodyLawFootDimensions(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanFootConstruction.IInputs {
  const definition = humanBodyAnatomyPrepare(params);
  return humanBodyLawFeet(definition, humanBodyLawTapes(definition.measures));
}
