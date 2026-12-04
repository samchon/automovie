import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeKerb } from "../../architecture/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeKerbData } from "./AutoMovieArchetypeKerbData";

/*
 * The recipe values AutoMovieArchetypeKerb publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace KerbRecipe {
  /* Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly AutoMovieArchetypeKerb.Kind[] = ["kerb", "step"];

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeKerb.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    depth: "m",
    length: "m",
    mass: "kg",
  };

  /* The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeKerb.Kind,
      Readonly<
        Record<AutoMovieArchetypeKerb.Dimension, IAutoMovieArchetypeBand>
      >
    >
  > = {
    kerb: {
      height: AutoMovieArchetypeBand.metres(
        0.1,
        0.15,
        AutoMovieArchetypeKerbData.UPSTAND,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.125,
        0.125,
        AutoMovieArchetypeKerbData.HB2,
      ),
      length: AutoMovieArchetypeBand.metres(
        0.915,
        0.915,
        AutoMovieArchetypeKerbData.HB2,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        72,
        72,
        `${AutoMovieArchetypeKerbData.HB2}: the whole unit, its bedded part below the road not modelled`,
      ),
    },
    step: {
      height: AutoMovieArchetypeBand.metres(
        0.196,
        0.196,
        `${AutoMovieArchetypeKerbData.IRC}: the riser's limit, which the model takes`,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.254,
        0.254,
        `${AutoMovieArchetypeKerbData.IRC}: the tread's limit, which the model takes`,
      ),
      length: AutoMovieArchetypeBand.metres(
        0.9,
        1.2,
        "a step's width; the code read sets the riser and the tread only",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        40,
        150,
        "a concrete or timber step; no source read gives a weight",
        true,
      ),
    },
  };
}
