import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrinkware } from "../AutoMovieArchetypeDrinkware";
import { DRINKWARE_BANDS } from "../constants/DRINKWARE_BANDS";

/*
 * The recipe values AutoMovieArchetypeDrinkware publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DrinkwareRecipe {
  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeDrinkware.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeDrinkware.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = DRINKWARE_BANDS;
}
