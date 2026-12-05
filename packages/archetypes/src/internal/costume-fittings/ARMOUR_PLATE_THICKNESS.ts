import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { ARMOUR_PLATE_SOURCE } from "./ARMOUR_PLATE_SOURCE";

/**
 * The plate's thickness band.
 */
export const ARMOUR_PLATE_THICKNESS: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(0.0015, 0.003, ARMOUR_PLATE_SOURCE);
