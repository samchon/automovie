import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBarbell } from "../../gym/AutoMovieArchetypeBarbell";
import { BARBELL_GRIP } from "./BARBELL_GRIP";
import { BARBELL_IWF } from "./BARBELL_IWF";
import { BARBELL_LOAD } from "./BARBELL_LOAD";

/** The band of each free dimension, by kind. */
export const BARBELL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarbell.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarbell.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  mens: {
    length: AutoMovieArchetypeBand.metres(2.2, 2.2, BARBELL_IWF),
    diameter: AutoMovieArchetypeBand.metres(0.028, 0.028, BARBELL_IWF),
    mass: AutoMovieArchetypeBand.of("kg", 20, 20, BARBELL_IWF),
    grip: BARBELL_GRIP,
    load: BARBELL_LOAD,
  },
  womens: {
    length: AutoMovieArchetypeBand.metres(2.01, 2.01, BARBELL_IWF),
    diameter: AutoMovieArchetypeBand.metres(0.025, 0.025, BARBELL_IWF),
    mass: AutoMovieArchetypeBand.of("kg", 15, 15, BARBELL_IWF),
    grip: BARBELL_GRIP,
    load: BARBELL_LOAD,
  },
};
