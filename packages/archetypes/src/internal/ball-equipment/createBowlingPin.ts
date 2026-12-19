import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { BOWLING_PIN_MASS } from "./BOWLING_PIN_MASS";
import { declareBowlingPin } from "./declareBowlingPin";

/** Draw and compile a ten-pin bowling pin. */
export function createBowlingPin(
  params: AutoMovieArchetypeBowlingPin.ICreateParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<"base" | "belly", "mass"> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "bowlingPin",
    units: { mass: "kg" },
    seed,
    bands: { mass: BOWLING_PIN_MASS },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBowlingPin(dimensions.value, params.id),
  );
}
