import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "./BOAT_BANDS";

/** The band of each free dimension, by kind. */
export const BOAT_RECIPE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBoat.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = BOAT_BANDS;
