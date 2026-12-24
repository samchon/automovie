import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";

/**
 * Concept2's published RowErg figures, read.
 */
const ROWING_MACHINE_CONCEPT2_SOURCE: string = "Concept2 RowErg (https://www.concept2.com/ergs/rowerg)";

/** The band of each rowing machine dimension the legs do not give. */
export const ROWING_MACHINE_BANDS: Readonly<Partial<Record<AutoMovieArchetypeRowingMachine.Dimension, IAutoMovieModelBand>>> = {
  length: AutoMovieArchetypeBand.metres(
    96 * AutoMovieArchetypeUnits.INCH,
    96 * AutoMovieArchetypeUnits.INCH,
    `${ROWING_MACHINE_CONCEPT2_SOURCE}: 96 in long`,
  ),
  width: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    `${ROWING_MACHINE_CONCEPT2_SOURCE}: 2 ft wide`,
  ),
};
