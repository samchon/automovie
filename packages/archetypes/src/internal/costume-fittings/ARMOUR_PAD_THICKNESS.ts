import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { ARMOUR_PAD_SOURCE } from "./ARMOUR_PAD_SOURCE";

/** A helmet's padding thickness band. */
export const ARMOUR_PAD_THICKNESS: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  0.75 * AutoMovieArchetypeUnits.INCH,
  0.75 * AutoMovieArchetypeUnits.INCH,
  ARMOUR_PAD_SOURCE,
  true,
);
