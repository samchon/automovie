import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { rangeHatchbackCarFigures } from "./rangeHatchbackCarFigures";
import { CAR_BANDS_DATA_HATCH } from "./CAR_BANDS_DATA_HATCH";

/**
 * The turns lock to lock of a class whose models state none: the span of the
 * hatchbacks' read grades, borrowed for want of the class's own.
 */
export const CAR_BANDS_DATA_TURNS: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.of(
  "",
  ...rangeHatchbackCarFigures("lockTurns"),
  `${CAR_BANDS_DATA_HATCH}: the grades' turns lock to lock, borrowed by a class whose models state none`,
  true,
);
