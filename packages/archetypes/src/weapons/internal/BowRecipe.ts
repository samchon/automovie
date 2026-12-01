import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBow } from "../AutoMovieArchetypeBow";
import { BOW_BANDS } from "../constants/BOW_BANDS";

/*
 * The recipe values AutoMovieArchetypeBow publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BowRecipe {
  /*
   * The band of each free dimension a kind's model and draw weight leave, by
   * kind; a recurve's brace is its model's (`BRACES`).
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBow.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBow.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BOW_BANDS;
}
