import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeHobble } from "../../models/animals/equine/AutoMovieArchetypeHobble";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { TWICE } from "../model-laws/TWICE";
import { EQUINE_HOBBLE_CUFF } from "./EQUINE_HOBBLE_CUFF";
import { declareHobble } from "./declareHobble";
import { fitEquineTack } from "./fitEquineTack";

/** Compile a hobble fitted to one equid's cannons. */
export function createHobble(
  cannon: number,
  params: AutoMovieArchetypeHobble.IParams,
): AutoMovieArchetype.IConstruction<never, AutoMovieArchetypeHobble.Dimension> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeHobble.Dimension>({
      family: "hobble",
      units: { cannon: "m", strap: "m" },
      fixed: { cannon, strap: params.strap },
      bands: {
        cannon: fitEquineTack(cannon),
        strap: fitEquineTack(params.strap),
      },
      constraints: [
        {
          terms: { strap: 1, cannon: -2 },
          minimum: AutoMovieCoreModelCompiler.derive(TWICE, {
            a: EQUINE_HOBBLE_CUFF.thickness,
          }),
          reason: "the cuffs stand clear of each other",
        },
      ],
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareHobble(dimensions.value, params.id));
}
