import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { HATCH_BANDS } from "./HATCH_BANDS";
import { HATCH_UNITS } from "./HATCH_UNITS";
import { declareHatch } from "./declareHatch";

/** Declare a steel roof hatch with its curb at model Y zero. */
export function createHatchArchetype(
  params: AutoMovieArchetypeHatch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHatch.Affordance,
  AutoMovieArchetypeHatch.Dimension
> {
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeHatch.Dimension> = {
    family: "hatch",
    units: HATCH_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { mass: params.mass },
    bands: HATCH_BANDS,
  };
  return declareHatch(params, draw);
}
