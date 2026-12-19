import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { CELL_FRONT_BANDS } from "./CELL_FRONT_BANDS";
import { CELL_FRONT_UNITS } from "./CELL_FRONT_UNITS";
import { declareCellFront } from "./declareCellFront";

/** Draw and compile a barred front across a prison cell's width. */
export function createCellFrontArchetype(
  params: AutoMovieArchetypeCellFront.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCellFront.Affordance,
  AutoMovieArchetypeCellFront.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCellFront.Dimension,
    object
  >({
    family: "cellFront",
    units: CELL_FRONT_UNITS,
    seed,
    fixed: params,
    bands: CELL_FRONT_BANDS,
    constraints: [
      {
        terms: { spacing: 1, diameter: 1 },
        maximum: params.width,
        reason: "a cell front holds at least two bars within the cell's width",
      },
    ],
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCellFront(dimensions.value, params.width, params.id),
  );
}
