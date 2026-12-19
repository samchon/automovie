import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { CAR_BANDS_DATA_HATCH } from "./CAR_BANDS_DATA_HATCH";

/**
 * The turns lock to lock of a class whose models state none: the span from the
 * Civic Sport's 2.2 to the Jazz Crosstar Advance's 2.63, borrowed for want of
 * the class's own.
 */
export const CAR_BANDS_DATA_TURNS: IAutoMovieModelBand =
  AutoMovieArchetypeBand.of(
    "",
    2.2,
    2.63,
    `${CAR_BANDS_DATA_HATCH}: the grades' turns lock to lock, borrowed by a class whose models state none`,
    true,
  );
