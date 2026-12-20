import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { SKI_BANDS } from "./SKI_BANDS";
import { SKI_LENGTHS } from "./SKI_LENGTHS";
import { SKI_UNITS } from "./SKI_UNITS";
import { declareSki } from "./declareSki";

/** Declare an alpine ski. */
export function createSkiArchetype(
  params: AutoMovieArchetypeSki.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSki.Affordance,
  AutoMovieArchetypeSki.Dimension
> {
  return declareSki({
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
  }, params);
}
