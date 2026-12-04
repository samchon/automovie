import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_BANDS } from "../../weapons/constants/SIEGE_BANDS";

/*
 * The recipe values AutoMovieArchetypeSiegeEngine publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SiegeEngineRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeSiegeEngine.Kind[] = [
    "trebuchet",
    "mangonel",
  ];

  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeSiegeEngine.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    armLength: "m",
    shortArm: "m",
    armMass: "kg",
    counterweight: "kg",
    projectile: "kg",
    axleHeight: "m",
    frameWidth: "m",
    cocked: "degrees",
    reach: "degrees",
    release: "degrees",
    winchRadius: "m",
    winchRatio: "",
    mass: "kg",
  };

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
