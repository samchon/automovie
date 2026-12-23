import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { BARBELL_BETWEEN } from "./BARBELL_BETWEEN";
import { BARBELL_IWF } from "./BARBELL_IWF";
import { BARBELL_SHOULDER } from "./BARBELL_SHOULDER";
import { BARBELL_SLEEVE } from "./BARBELL_SLEEVE";

/** What both bars share: the room between the collars, a collar and a sleeve. */
const COMMON = {
  between: AutoMovieArchetypeBand.metres(BARBELL_BETWEEN, BARBELL_BETWEEN, BARBELL_IWF),
  shoulder: AutoMovieArchetypeBand.metres(BARBELL_SHOULDER, BARBELL_SHOULDER, BARBELL_IWF),
  sleeve: AutoMovieArchetypeBand.metres(BARBELL_SLEEVE, BARBELL_SLEEVE, BARBELL_IWF),
} as const;

/** The band of each free dimension, by kind. */
export const BARBELL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarbell.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarbell.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  mens: {
    ...COMMON,
    length: AutoMovieArchetypeBand.metres(2.2, 2.2, BARBELL_IWF),
    diameter: AutoMovieArchetypeBand.metres(0.028, 0.028, BARBELL_IWF),
    mass: AutoMovieArchetypeBand.of("kg", 20, 20, BARBELL_IWF),
  },
  womens: {
    ...COMMON,
    length: AutoMovieArchetypeBand.metres(2.01, 2.01, BARBELL_IWF),
    diameter: AutoMovieArchetypeBand.metres(0.025, 0.025, BARBELL_IWF),
    mass: AutoMovieArchetypeBand.of("kg", 15, 15, BARBELL_IWF),
  },
};
