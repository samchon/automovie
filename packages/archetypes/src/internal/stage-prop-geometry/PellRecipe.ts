import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePell } from "../../weapons/AutoMovieArchetypePell";

/*
 * The recipe values AutoMovieArchetypePell publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PellRecipe {
  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypePell.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    diameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension. */
  export const BANDS: Readonly<
    Record<AutoMovieArchetypePell.Dimension, IAutoMovieArchetypeBand>
  > = {
    height: AutoMovieArchetypeBand.metres(
      1.83,
      1.83,
      "a post standing six feet above the ground, Vegetius, De Re Militari I.11, recalled and not read at a source",
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.15,
      0.25,
      "a post about as thick as a man's trunk is wide, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      23,
      63,
      "an oak post of these sizes at about 700 kg per cubic metre, not read at a source",
      true,
    ),
  };
}
