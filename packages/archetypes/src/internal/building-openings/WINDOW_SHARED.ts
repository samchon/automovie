import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { WINDOW_SILL } from "./WINDOW_SILL";
import { WINDOW_SIZE } from "./WINDOW_SIZE";

/**
 * The bands every window shares.
 */
export const WINDOW_SHARED: Readonly<
  Partial<Record<AutoMovieArchetypeWindow.Dimension, IAutoMovieModelBand>>
> = {
  width: AutoMovieArchetypeBand.metres(0.6, 1.2, WINDOW_SIZE, true),
  height: AutoMovieArchetypeBand.metres(0.9, 1.2, WINDOW_SIZE, true),
  sillHeight: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    0.914,
    WINDOW_SILL,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    40,
    90,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
