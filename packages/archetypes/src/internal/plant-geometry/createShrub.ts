import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { SHRUB_BANDS } from "./SHRUB_BANDS";
import { SHRUB_UNITS } from "./SHRUB_UNITS";
import { declareShrub } from "./declareShrub";

/** Declare a common boxwood. */
export function createShrub(
  params: AutoMovieArchetypeShrub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShrub.Affordance,
  AutoMovieArchetypeShrub.Dimension
> {
  return declareShrub(
    {
      family: "shrub",
      units: SHRUB_UNITS,
      seed,
      fixed: params,
      bands: SHRUB_BANDS,
    },
    params.location,
    params.id,
  );
}
