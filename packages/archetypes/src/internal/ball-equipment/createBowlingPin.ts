import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { BOWLING_PIN_MASS } from "./BOWLING_PIN_MASS";
import { declareBowlingPin } from "./declareBowlingPin";

/** Declare a ten-pin bowling pin. */
export function createBowlingPin(
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
  seed?: number,
): IAutoMovieModelDeclaration<"base" | "belly", "mass"> {
  return declareBowlingPin({
    family: "bowlingPin",
    units: { mass: "kg" },
    seed,
    bands: { mass: BOWLING_PIN_MASS },
  }, params);
}
