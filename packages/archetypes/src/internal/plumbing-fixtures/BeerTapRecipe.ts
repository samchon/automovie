import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";

/*
 * The recipe values AutoMovieArchetypeBeerTap publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BeerTapRecipe {
  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeBeerTap.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypeBeerTap.Dimension, IAutoMovieArchetypeBand>
  > = {
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      6,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
