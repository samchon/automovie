
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBag } from "../AutoMovieArchetypeBag";
import { BAG_BANDS } from "../constants/BAG_BANDS";

/*
 * The recipe values AutoMovieArchetypeBag publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BagRecipe {

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBag.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBag.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BAG_BANDS;
}
