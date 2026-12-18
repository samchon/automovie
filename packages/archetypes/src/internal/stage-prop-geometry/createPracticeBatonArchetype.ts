import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_OPTIONS } from "./CLUB_BUILD_OPTIONS";
import { declarePracticeBaton } from "./declarePracticeBaton";

/** Draw and compile a practice baton. */
export function createPracticeBatonArchetype(
  params: Omit<AutoMovieArchetypePracticeBaton.IParams, "model"> &
    Pick<AutoMovieArchetypeClub.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePracticeBaton.Affordance,
  AutoMovieArchetypePracticeBaton.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypePracticeBaton.Dimension>({
      family: "club",
      units: { length: "m", diameter: "m", mass: "kg" },
      seed,
      fixed: params,
      choices: {
        kind: { value: "baton", options: CLUB_BUILD_OPTIONS },
        model: {
          value: params.model,
          options: {
            mp24: { figures: CLUB_BUILD_MODELS.baton.mp24 },
            mp26: { figures: CLUB_BUILD_MODELS.baton.mp26 },
          },
        },
      },
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePracticeBaton(dimensions.value, params.id),
  );
}
