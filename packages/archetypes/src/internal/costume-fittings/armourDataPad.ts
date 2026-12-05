import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { ARMOUR_DATA_PAD } from "./ARMOUR_DATA_PAD";

/** A helmet's padding thickness band. */
export const armourDataPad: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.75 * AutoMovieArchetypeUnits.INCH,
  0.75 * AutoMovieArchetypeUnits.INCH,
  ARMOUR_DATA_PAD,
  true,
);
