import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolWater } from "../../sport/AutoMovieArchetypePoolWater";

/*
 * The recipe values AutoMovieArchetypePoolWater publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PoolWaterRecipe {
  /* Both horizontal spans are measured in metres. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypePoolWater.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    width: "m",
    length: "m",
  };

  /* Provisional authoring spans from one lane to a full pool surface. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypePoolWater.Dimension, IAutoMovieArchetypeBand>
  > = {
    width: AutoMovieArchetypeBand.metres(
      2.5,
      25,
      "Pool water staging span",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      5,
      50,
      "Pool water staging span",
      true,
    ),
  };
}
