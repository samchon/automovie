import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { LARIAT_BANDS } from "./LARIAT_BANDS";
import { LARIAT_UNITS } from "./LARIAT_UNITS";
import { declareLariat } from "./declareLariat";

/** Draw and compile a lariat laid open on the floor. */
export function createLariatArchetype(
  params: AutoMovieArchetypeLariat.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLariat.Affordance,
  AutoMovieArchetypeLariat.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeLariat.Dimension>({
      family: "lariat",
      units: LARIAT_UNITS,
      seed,
      fixed: params,
      bands: LARIAT_BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareLariat(dimensions.value, params.id));
}
