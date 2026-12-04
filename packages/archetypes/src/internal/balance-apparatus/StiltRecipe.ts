import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

/*
 * The recipe values AutoMovieArchetypeStilt publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace StiltRecipe {
  /* The pole's radius, metres. An estimate, not read at a source. */
  export const POLE: number = 0.025;

  /* The platform's thickness, metres. An estimate. */
  export const PLATFORM: number = 0.03;

  /* Each dimension's unit. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeStilt.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    height: "m",
    length: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypeStilt.Dimension, IAutoMovieArchetypeBand>
  > = {
    height: AutoMovieArchetypeBand.metres(
      0.3,
      1.2,
      "an estimate: from a child's peg stilt to a parade stilt; no maker's sheet was read",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.22,
      0.3,
      "an estimate: a shoe's length",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1,
      4,
      "an estimate; no maker's sheet was read",
      true,
    ),
  };
}
