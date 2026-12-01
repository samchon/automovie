import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStorage } from "../AutoMovieArchetypeStorage";
import { STORAGE_BANDS } from "../constants/STORAGE_BANDS";

/*
 * The recipe values AutoMovieArchetypeStorage publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StorageRecipe {
  /*
   * Lists the applicable fixed or drawn dimensions by kind. Catalogue-owned figures come from the selected model.
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeStorage.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeStorage.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = STORAGE_BANDS;
}
