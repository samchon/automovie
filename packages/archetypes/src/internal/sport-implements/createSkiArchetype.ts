import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { SKI_BANDS } from "./SKI_BANDS";
import { SKI_LENGTHS } from "./SKI_LENGTHS";
import { SKI_UNITS } from "./SKI_UNITS";
import { declareSki } from "./declareSki";

/** Draw and compile an alpine ski. */
export function createSkiArchetype(
  params: AutoMovieArchetypeSki.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSki.Affordance,
  AutoMovieArchetypeSki.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSki.Dimension,
    { size: AutoMovieArchetypeSki.Length }
  >({
    family: "ski",
    units: SKI_UNITS,
    seed,
    fixed: params,
    bands: SKI_BANDS,
    choices: {
      size: {
        value: params.size,
        options: {
          "163cm": { figures: SKI_LENGTHS["163cm"] },
          "169cm": { figures: SKI_LENGTHS["169cm"] },
          "175cm": { figures: SKI_LENGTHS["175cm"] },
          "180cm": { figures: SKI_LENGTHS["180cm"] },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSki(dimensions.value, params.id));
}
