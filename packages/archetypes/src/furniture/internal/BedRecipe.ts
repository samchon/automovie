import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBed } from "../AutoMovieArchetypeBed";
import { BED_BANDS } from "../constants/BED_BANDS";

/*
 * The recipe values AutoMovieArchetypeBed publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BedRecipe {
  /*
   * Band dimensions by saved kind. The loose-mattress catalogue owns its width and length.
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBed.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBed.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BED_BANDS;
}
