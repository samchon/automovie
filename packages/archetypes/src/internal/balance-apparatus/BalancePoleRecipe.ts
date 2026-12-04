import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBalancePole } from "../../gym/AutoMovieArchetypeBalancePole";

/*
 * The recipe values AutoMovieArchetypeBalancePole publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BalancePoleRecipe {
  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeBalancePole.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    diameter: "m",
    grip: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypeBalancePole.Dimension, IAutoMovieArchetypeBand>
  > = {
    length: AutoMovieArchetypeBand.metres(
      4,
      10,
      "an estimate: wire walkers' poles run from a few metres to about ten; no maker's sheet was read",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.04,
      "an estimate; no maker's sheet was read",
      true,
    ),
    grip: AutoMovieArchetypeBand.metres(
      0.5,
      0.8,
      "an estimate: the hands about shoulder width or a little wider; no source was read",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      5,
      15,
      "an estimate; no maker's sheet was read",
      true,
    ),
  };
}
