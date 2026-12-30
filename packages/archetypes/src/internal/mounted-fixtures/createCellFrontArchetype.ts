import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { CELL_FRONT_BANDS } from "./CELL_FRONT_BANDS";
import { CELL_FRONT_FIT } from "./CELL_FRONT_FIT";
import { CELL_FRONT_UNITS } from "./CELL_FRONT_UNITS";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { FIXTURE_SIZES } from "./FIXTURE_SIZES";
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
    fixed: { flatWidth: FIXTURE_SIZES.cellFront.flatWidth, ...given },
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
    constraints: CELL_FRONT_FIT,
  };
  return declareCellFront(
    location,
    id,
    draw,
    colors?.bars ?? FIXTURE_COLORS.cellFront.bars,
  );
}

type Dimension = AutoMovieArchetypeCellFront.Dimension;
