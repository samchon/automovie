import { CLUB_RULE_SOURCE } from "./CLUB_RULE_SOURCE";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { declareBaseballBat } from "./declareBaseballBat";

/** Declare one of the four measured baseball bats. */
export function createBaseballBatArchetype(
  params: Omit<AutoMovieArchetypeBaseballBat.IParams, "model"> &
    Pick<AutoMovieArchetypeClub.IParams, "model">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBaseballBat.Affordance,
  AutoMovieArchetypeBaseballBat.Dimension
> {
  return declareBaseballBat(params, {
    family: "club",
    units: CLUB_BUILD_UNITS,
    seed,
    fixed: params,
    limits: {
      diameter: {
        minimum: 0, maximum: 2.61 * AutoMovieArchetypeUnits.INCH, open: "minimum", required: true,
        unit: "m", source: CLUB_RULE_SOURCE,
      },
      handleDiameter: {
        minimum: 0, maximum: "diameter", open: "both", required: true,
        unit: "m", source: "Measure the handle below the taper to the wider barrel.",
      },
    },
    choices: {
      kind: { value: "bat", options: { bat: {} } },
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
}
