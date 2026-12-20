import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { CELL_FRONT_BANDS } from "./CELL_FRONT_BANDS";
import { CELL_FRONT_UNITS } from "./CELL_FRONT_UNITS";
import { declareCellFront } from "./declareCellFront";

type Dimension = AutoMovieArchetypeCellFront.Dimension;

/** Declare a barred front across a prison cell's width. */
export function createCellFrontArchetype(
  params: AutoMovieArchetypeCellFront.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCellFront.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.spacing !== undefined) fixed.spacing = params.spacing;
  if (params.brace !== undefined) fixed.brace = params.brace;
  if (params.flat !== undefined) fixed.flat = params.flat;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareCellFront(params.location, params.width, params.id, {
    family: "cellFront",
    units: CELL_FRONT_UNITS,
    seed,
    fixed,
    bands: CELL_FRONT_BANDS,
    limits: {
      mass: {
        minimum: 0,
        maximum: null,
        open: "minimum",
        required: true,
        unit: "kg",
        source: "Author-supplied mass per cell-front bar",
      },
    },
    constraints: [
      {
        terms: { spacing: 1, diameter: 1 },
        maximum: params.width,
        reason: "a cell front holds at least two bars within the cell's width",
      },
    ],
  });
}
