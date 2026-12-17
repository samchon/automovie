import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeCrosstie } from "../../architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { TIE_SIZES } from "../track-construction/TIE_SIZES";
import type { ICrosstieChoices } from "./ICrosstieChoices";
import { declareCrosstie } from "./declareCrosstie";

/** Draw and compile a timber railway crosstie. */
export function createCrosstieArchetype(
  params: AutoMovieArchetypeCrosstie.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCrosstie.Affordance,
  AutoMovieArchetypeCrosstie.Dimension
> {
  const section = TIE_SIZES.section.crosstie!;
  const length = TIE_SIZES.length.crosstie!;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCrosstie.Dimension,
    ICrosstieChoices
  >({
    family: "obstacle",
    units: { length: "m", height: "m", width: "m", mass: "kg" },
    seed,
    fixed: params,
    bands: OBSTACLE_BANDS.crosstie,
    choices: {
      section: {
        value: params.section,
        options: {
          "7x9in": { figures: section["7x9in"] },
          "6x8in": { figures: section["6x8in"] },
          "7x8in": { figures: section["7x8in"] },
        },
      },
      tieLength: {
        value: params.tieLength,
        options: {
          "8ft6in": { figures: length["8ft6in"] },
          "8ft": { figures: length["8ft"] },
          "9ft": { figures: length["9ft"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCrosstie(dimensions.value, params.id),
  );
}
