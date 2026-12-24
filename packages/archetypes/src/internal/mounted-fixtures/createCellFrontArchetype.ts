import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { CELL_FRONT_BANDS } from "./CELL_FRONT_BANDS";
import { CELL_FRONT_FLAT_WIDTH } from "./CELL_FRONT_FLAT_WIDTH";
import { CELL_FRONT_UNITS } from "./CELL_FRONT_UNITS";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { declareCellFront } from "./declareCellFront";

/** Declare a barred front across a prison cell's width. */
export function createCellFrontArchetype(
  params: AutoMovieArchetypeCellFront.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCellFront.Affordance, Dimension> {
  const { location, id, source, colors, ...given } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "cellFront",
    units: CELL_FRONT_UNITS,
    seed,
    fixed: { flatWidth: CELL_FRONT_FLAT_WIDTH, ...given },
    choices: {
      source: specimenChoice<Dimension>(
        source,
        CELL_FRONT_BANDS,
        CELL_FRONT_UNITS,
      ),
    },
    limits: {
      width: authoredLimit("m", "The cell has a width."),
      flatWidth: authoredLimit("m", "The flat bars have a width."),
      mass: authoredLimit("kg", "Each bar has a weight."),
    },
    constraints: [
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
        terms: { height: 1, brace: -1 },
        minimum: 0,
        reason: "A flat bar braces the grille below the ceiling.",
      },
    ],
  };
  return declareCellFront(
    location,
    id,
    draw,
    colors?.bars ?? FIXTURE_COLORS.cellFront.bars,
  );
}

type Dimension = AutoMovieArchetypeCellFront.Dimension;
