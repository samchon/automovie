import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLight } from "../AutoMovieArchetypeLight";
import { LIGHT_BANDS } from "../constants/LIGHT_BANDS";

/*
 * The recipe values AutoMovieArchetypeLight publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace LightRecipe {
  /*
   * Applicable finite measurements for candle, torch, pendant, standing forms and lantern.
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeLight.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeLight.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = LIGHT_BANDS;
}
