import type { AutoMovieArchetypeDumbbell } from "../../gym/AutoMovieArchetypeDumbbell";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/** The band of each free dimension, by kind. */
export const DUMBBELL_BANDS: Readonly<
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
