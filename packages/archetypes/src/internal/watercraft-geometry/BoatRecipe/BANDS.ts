import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBoat } from "../../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_BANDS } from "../../../vehicles/constants/BOAT_BANDS";

/** The band of each free dimension, by kind. */
export const BANDS: Readonly<
  Record<
    AutoMovieArchetypeBoat.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeBoat.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = BOAT_BANDS;
