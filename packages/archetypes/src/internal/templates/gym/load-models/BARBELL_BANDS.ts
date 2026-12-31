import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeBarbell } from "../../../../templates/gym/AutoMovieArchetypeBarbell";
import { BARBELL_IWF } from "./BARBELL_IWF";

/** The band of each free dimension, by kind. */
export const BARBELL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarbell.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarbell.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  mens: {
    length: AutoMovieArchetypeDraw.value("m", 2.2, BARBELL_IWF),
    diameter: AutoMovieArchetypeDraw.value("m", 0.028, BARBELL_IWF),
    mass: AutoMovieArchetypeDraw.value("kg", 20, BARBELL_IWF),
  },
  womens: {
    length: AutoMovieArchetypeDraw.value("m", 2.01, BARBELL_IWF),
    diameter: AutoMovieArchetypeDraw.value("m", 0.025, BARBELL_IWF),
    mass: AutoMovieArchetypeDraw.value("kg", 15, BARBELL_IWF),
  },
};
