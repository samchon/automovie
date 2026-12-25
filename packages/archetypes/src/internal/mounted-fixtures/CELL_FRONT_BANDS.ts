import type { IAutoMovieModelValue } from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { CELL_FRONT_CEILING } from "../building-openings/CELL_FRONT_CEILING";
import { CELL_FRONT_GRILLE } from "../building-openings/CELL_FRONT_GRILLE";

/** The cited band of each free dimension. */
export const CELL_FRONT_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeCellFront.Dimension, IAutoMovieModelValue>>
> = {
  height: AutoMovieArchetypeBand.value(
    "m",
    8 * AutoMovieArchetypeUnits.FOOT,
    CELL_FRONT_CEILING,
  ),
  diameter: AutoMovieArchetypeBand.value(
    "m",
    (7 / 8) * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  spacing: AutoMovieArchetypeBand.value(
    "m",
    4 * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  brace: AutoMovieArchetypeBand.value(
    "m",
    12 * AutoMovieArchetypeUnits.INCH,
    CELL_FRONT_GRILLE,
  ),
  flat: AutoMovieArchetypeBand.value(
    "m",
    (3 / 16) * AutoMovieArchetypeUnits.INCH,
    {
      type: "web",
      title: "Minnesota Rule 2900.0600 subp. 13",
      address: "https://www.revisor.mn.gov/rules/2900.0600/",
      reads: 'grillage bars with "lateral bar supports 3/16 inch thick"',
    },
  ),
};
