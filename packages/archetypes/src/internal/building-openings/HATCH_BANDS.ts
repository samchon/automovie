import type { AutoMovieArchetypeHatch } from "../../architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HATCH_DATA_BILCO } from "./HATCH_DATA_BILCO";

/** The admitted 50 to 83 kilogram range for the fixed roof hatch. */
export const HATCH_BANDS: Readonly<Record<AutoMovieArchetypeHatch.Dimension, IAutoMovieArchetypeBand>> = {
  mass: AutoMovieArchetypeBand.of("kg", 50, 83, HATCH_DATA_BILCO),
};
