import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { STORAGE_BANDS } from "../../furniture/constants/STORAGE_BANDS";

/*
 * The recipe values AutoMovieArchetypeStorage publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StorageRecipe {
  /*
   * Gives the unit for each dimension in the bands, catalogue figures and provenance.
   */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeStorage.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    width: "m",
    height: "m",
    depth: "m",
    pullHeight: "m",
    swing: "degrees",
    travel: "m",
    legs: "m",
    mass: "kg",
  };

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
