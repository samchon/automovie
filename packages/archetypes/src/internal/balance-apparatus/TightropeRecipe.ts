import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeTightrope } from "../../gym/AutoMovieArchetypeTightrope";

/*
 * The recipe values AutoMovieArchetypeTightrope publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace TightropeRecipe {
  /* A post's radius, metres. An estimate, not read at a source. */
  export const POST: number = 0.06;

  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeTightrope.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    span: "m",
    diameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypeTightrope.Dimension, IAutoMovieArchetypeBand>
  > = {
    height: AutoMovieArchetypeBand.metres(
      0.3,
      3,
      "an estimate: from a park slackline to a circus low wire; no rigging sheet was read",
      true,
    ),
    span: AutoMovieArchetypeBand.metres(
      3,
      30,
      "an estimate: a training wire to a long slackline; no rigging sheet was read",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.012,
      0.025,
      "an estimate: a walking cable's thickness, or a flat line's width; no rigging sheet was read",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      20,
      200,
      "an estimate, posts included",
      true,
    ),
  };
}
