import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeDumbbell } from "../../gym/AutoMovieArchetypeDumbbell";

/*
 * The recipe values AutoMovieArchetypeDumbbell publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace DumbbellRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeDumbbell.Kind[] = ["fixed"];

  /* A head's thickness in its own radii. An estimate, not read at a source. */
  export const SQUAT: number = 0.8;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeDumbbell.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    handle: "m",
    diameter: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeDumbbell.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeDumbbell.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    fixed: {
      handle: AutoMovieArchetypeBand.metres(
        0.12,
        0.14,
        "an estimate: a handle a little longer than a hand's breadth; no maker's sheet was read",
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.028,
        0.034,
        "an estimate: from a barbell's 28 mm grip to a thick rubber dumbbell's handle; no maker's sheet was read",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1,
        40,
        "an estimate of the range a gym's rack carries; no maker's sheet was read",
        true,
      ),
    },
  };
}
