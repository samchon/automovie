import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

/*
 * The recipe values AutoMovieArchetypeClimbingRope publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ClimbingRopeRecipe {
  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeClimbingRope.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    anchor: "m",
    length: "m",
    diameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypeClimbingRope.Dimension, IAutoMovieArchetypeBand>
  > = {
    anchor: AutoMovieArchetypeBand.metres(
      4,
      12,
      "an estimate: a gym's beam to a helicopter boom over a fast-rope; no rigging sheet was read",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      4,
      12,
      "an estimate: a gym climbing rope to a fast-rope; no rigging sheet was read",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.045,
      "an estimate: a gym climbing rope to a fast-rope's thickness; no rigging sheet was read",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      15,
      "an estimate: a fibre rope of the lengths above at 0.6 to 1.2 kg a metre",
      true,
    ),
  };
}
