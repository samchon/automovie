import { CLUB_BUILD_BANDS } from "./CLUB_BUILD_BANDS";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { declarePracticeBaton } from "./declarePracticeBaton";

/** Declare a practice baton. */
export function createPracticeBatonArchetype(
  params: Omit<AutoMovieArchetypePracticeBaton.IParams, "model"> &
    Pick<AutoMovieArchetypeClub.IParams, "model">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePracticeBaton.Affordance,
  AutoMovieArchetypeClub.Dimension
> {
  return declarePracticeBaton(params, {
    family: "club",
    units: CLUB_BUILD_UNITS,
    seed,
    fixed: params,
    bands: { diameter: CLUB_BUILD_BANDS.baton.diameter! },
    limits: {
      mass: {
        minimum: 0, maximum: null, open: "minimum", required: true,
        unit: "kg", source: "Weigh the actual practice baton.",
      },
    },
    choices: {
      kind: { value: "baton", options: { baton: {} } },
      model: {
        value: params.model,
        options: {
          mp24: { figures: CLUB_BUILD_MODELS.baton.mp24 },
          mp26: { figures: CLUB_BUILD_MODELS.baton.mp26 },
        },
      },
    },
  });
}
