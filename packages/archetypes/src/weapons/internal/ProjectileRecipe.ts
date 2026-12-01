import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeProjectile } from "../AutoMovieArchetypeProjectile";
import { PROJECTILE_BANDS } from "../constants/PROJECTILE_BANDS";

/*
 * The recipe values AutoMovieArchetypeProjectile publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ProjectileRecipe {
  /*
   * European ash's density at 12 % moisture, kilograms per cubic metre (The
   * Wood Database, https://www.wood-database.com/european-ash/), the Met's
   * bolts being steel on oak and ash.
   */
  export const ASH: number = 680;

  /*
   * The band of each free dimension an object leaves, by kind: an arrow's and a
   * bolt's provisional bands are drawn only for the object that does not give
   * the figure.
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeProjectile.Kind,
      Readonly<
        Partial<
          Record<
            AutoMovieArchetypeProjectile.Dimension,
            IAutoMovieArchetypeBand
          >
        >
      >
    >
  > = PROJECTILE_BANDS;
}
