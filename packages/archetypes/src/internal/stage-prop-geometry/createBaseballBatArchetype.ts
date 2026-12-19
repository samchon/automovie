import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_OPTIONS } from "./CLUB_BUILD_OPTIONS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { declareBaseballBat } from "./declareBaseballBat";

/** Draw and compile one of the four measured baseball bats. */
export function createBaseballBatArchetype(
  params: Omit<AutoMovieArchetypeBaseballBat.IParams, "model"> &
    Pick<AutoMovieArchetypeClub.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBaseballBat.Affordance,
  AutoMovieArchetypeBaseballBat.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeBaseballBat.Dimension>({
      family: "club",
      units: CLUB_BUILD_UNITS,
      seed,
      fixed: params,
      choices: {
        kind: { value: "bat", options: CLUB_BUILD_OPTIONS },
        model: {
          value: params.model,
          options: {
            s154: { figures: CLUB_BUILD_MODELS.bat.s154 },
            s155: { figures: CLUB_BUILD_MODELS.bat.s155 },
            t153: { figures: CLUB_BUILD_MODELS.bat.t153 },
            t156: { figures: CLUB_BUILD_MODELS.bat.t156 },
          },
        },
      },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBaseballBat(dimensions.value, params.id),
  );
}
