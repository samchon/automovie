import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { ARMOUR_DATA_PLATE } from "./ARMOUR_DATA_PLATE";

/**
 * The plate's thickness band.
 */
export const armourDataThickness: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(0.0015, 0.003, ARMOUR_DATA_PLATE);
