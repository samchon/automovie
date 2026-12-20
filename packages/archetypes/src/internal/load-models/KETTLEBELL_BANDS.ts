import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { KETTLEBELL_BELL } from "./KETTLEBELL_BELL";

/** The band of each free dimension, by kind. */
export const KETTLEBELL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeKettlebell.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeKettlebell.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  competition: {
    height: AutoMovieArchetypeBand.metres(0.28, 0.28, KETTLEBELL_BELL),
    handleDiameter: AutoMovieArchetypeBand.metres(0.032, 0.032, KETTLEBELL_BELL),
    mass: AutoMovieArchetypeBand.of("kg", 16, 16, KETTLEBELL_BELL),
  },
};
