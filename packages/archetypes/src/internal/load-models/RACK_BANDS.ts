import type { AutoMovieArchetypeRack } from "../../gym/AutoMovieArchetypeRack";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/** The band of each free dimension, by kind. */
export const RACK_BANDS: Readonly<
  Record<
    AutoMovieArchetypeRack.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeRack.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  squat: {
    height: AutoMovieArchetypeBand.metres(
      1.8,
      2.3,
      "an estimate; no maker's sheet was read",
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      1.05,
      1.2,
      "an estimate: inside a barbell's 1.31 m between collars; no maker's sheet was read",
      true,
    ),
    rest: AutoMovieArchetypeBand.metres(
      0.9,
      1.6,
      "an estimate: from a bench press's rest to a tall lifter's shoulders; no maker's sheet was read",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      80,
      "an estimate; no maker's sheet was read",
      true,
    ),
  },
};
