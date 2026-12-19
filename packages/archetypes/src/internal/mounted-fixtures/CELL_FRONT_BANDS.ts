import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { CELL_FRONT_CEILING } from "../building-openings/CELL_FRONT_CEILING";
import { CELL_FRONT_GRILLE } from "../building-openings/CELL_FRONT_GRILLE";

/** The band of each free dimension. */
export const CELL_FRONT_BANDS: Readonly<
  Record<AutoMovieArchetypeCellFront.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    8 * AutoMovieArchetypeUnits.FOOT,
    8 * AutoMovieArchetypeUnits.FOOT,
    CELL_FRONT_CEILING,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    (7 / 8) * AutoMovieArchetypeUnits.INCH,
    (7 / 8) * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  spacing: AutoMovieArchetypeBand.metres(
    4 * AutoMovieArchetypeUnits.INCH,
    4 * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  brace: AutoMovieArchetypeBand.metres(
    12 * AutoMovieArchetypeUnits.INCH,
    12 * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  flat: AutoMovieArchetypeBand.metres(
    (3 / 16) * AutoMovieArchetypeUnits.INCH,
    (3 / 16) * AutoMovieArchetypeUnits.INCH,
    'Minnesota Rule 2900.0600 subp. 13: grillage bars with "lateral bar supports 3/16 inch thick" (https://www.revisor.mn.gov/rules/2900.0600/)',
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    6,
    9,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
