import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ARMOUR_PLATE_SOURCE } from "./ARMOUR_PLATE_SOURCE";

/**
 * The plate's thickness band.
 */
export const ARMOUR_PLATE_THICKNESS: IAutoMovieModelBand =
  AutoMovieArchetypeBand.metres(0.0015, 0.003, ARMOUR_PLATE_SOURCE);
