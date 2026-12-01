import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSiegeEngine } from "../AutoMovieArchetypeSiegeEngine";
import { SIEGE_BANDS } from "../constants/SIEGE_BANDS";

/*
 * The recipe values AutoMovieArchetypeSiegeEngine publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SiegeEngineRecipe {
  /* The band of each dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeSiegeEngine.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeSiegeEngine.Dimension,
            IAutoMovieArchetypeBand
          >
        >
      >
    >
  > = SIEGE_BANDS;
}
