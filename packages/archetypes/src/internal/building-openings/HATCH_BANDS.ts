import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { HATCH_DATA_BILCO } from "./HATCH_DATA_BILCO";

/** The admitted 50 to 83 kilogram range for the fixed roof hatch. */
export const HATCH_BANDS: Readonly<Record<AutoMovieArchetypeHatch.Dimension, IAutoMovieModelBand>> = {
  mass: AutoMovieArchetypeBand.of("kg", 50, 83, HATCH_DATA_BILCO),
};
