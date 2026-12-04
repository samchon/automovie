import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeValve } from "../../architecture/AutoMovieArchetypeValve";

/*
 * The recipe values AutoMovieArchetypeValve publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ValveRecipe {
  /*
   * Each valve's figures, metres, the default first: NIBCO F-617-ON class 125
   * iron gate valve sheet, the 4 in (100 mm) valve 24.00 in (610 mm) high open
   * with a 10 in (254 mm) handwheel, the 6 in (150 mm) valve 31.06 in (789 mm)
   * high open with a 12 in (305 mm) handwheel, the handwheel the drawing's
   * dimension C (https://cdn.bath1.com/pdf/nibco/FT617ONBI.pdf).
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeValve.Model,
      Readonly<Partial<Record<AutoMovieArchetypeValve.Dimension, number>>>
    >
  > = {
    "4in": { bore: 0.1, height: 0.61, wheel: 0.254 },
    "6in": { bore: 0.15, height: 0.789, wheel: 0.305 },
  };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeValve.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    bore: "m",
    height: "m",
    wheel: "m",
    mass: "kg",
  };

  /* The band of the free dimension. */
  export const BANDS: Readonly<Record<"mass", IAutoMovieArchetypeBand>> = {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      90,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
