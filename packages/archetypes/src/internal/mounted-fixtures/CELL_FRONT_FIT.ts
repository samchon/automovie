import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";

/** The end bars fit, the flats clear the ceiling and each row leaves space between members. */
export const CELL_FRONT_FIT: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCellFront.Dimension>[] = [
  {
    terms: { width: 1, spacing: -1, diameter: -1 },
    minimum: 0,
    reason: "a cell front holds at least two bars within the cell's width",
  },
  {
    terms: { spacing: 1, diameter: -1 },
    minimum: 0,
    open: "minimum",
    reason: "Neighbouring bars stand apart.",
  },
  {
    terms: { brace: 1, flatWidth: -1 },
    minimum: 0,
    open: "minimum",
    reason: "Neighbouring flat bars lie apart.",
  },
  {
    terms: { height: 1, brace: -1, flatWidth: -0.5 },
    minimum: 0,
    open: "minimum",
    reason: "A flat bar braces the grille below the ceiling.",
  },
];
