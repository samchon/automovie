import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCart } from "../AutoMovieArchetypeCart";
import { CART_BANDS } from "../constants/CART_BANDS";

/*
 * The recipe values AutoMovieArchetypeCart publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CartRecipe {
  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeCart.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeCart.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = CART_BANDS;
}
