import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { ARMOUR_PAD_SOURCE } from "./ARMOUR_PAD_SOURCE";

/** A helmet's padding thickness band. */
export const ARMOUR_PAD_THICKNESS: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.75 * AutoMovieArchetypeUnits.INCH,
  0.75 * AutoMovieArchetypeUnits.INCH,
  ARMOUR_PAD_SOURCE,
  true,
);
