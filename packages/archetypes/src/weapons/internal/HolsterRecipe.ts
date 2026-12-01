
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHolster } from "../AutoMovieArchetypeHolster";
import { HOLSTER_BANDS } from "../constants/HOLSTER_BANDS";
import { HOLSTER_BLADES } from "../constants/HOLSTER_BLADES";

/*
 * The recipe values AutoMovieArchetypeHolster publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace HolsterRecipe {

  /*
   * The blades by kind, the default first, each made with Wulflund's fit: a
   * read sword's figures whole, or a kind's blade bands moved out, provisional
   * where the blade's are.
   */
  export const BLADES: Readonly<AutoMovieArchetypeHolster.IBlades> =
    HOLSTER_BLADES;

  /* The band of each free dimension a ride or a blade leaves, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeHolster.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeHolster.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = HOLSTER_BANDS;
}
