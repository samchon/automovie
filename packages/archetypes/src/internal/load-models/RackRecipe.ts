import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRack } from "../../gym/AutoMovieArchetypeRack";

/*
 * The recipe values AutoMovieArchetypeRack publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace RackRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeRack.Kind[] = ["squat"];

  /* An upright's square section, metres. An estimate, not read at a source. */
  export const POST: number = 0.06;

  /*
   * A hook's reach before its upright, metres. An estimate, not read at a
   * source.
   */
  export const HOOK: number = 0.08;

  /* A hook's thickness, metres. An estimate, not read at a source. */
  export const LIP: number = 0.02;

  /*
   * How far a resting bar's axis lies above the hook's top, metres: half a 28
   * mm bar.
   */
  export const SEAT: number = 0.014;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeRack.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    width: "m",
    rest: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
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
}
