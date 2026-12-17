import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeKettlebell } from "../../gym/AutoMovieArchetypeKettlebell";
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
    height: AutoMovieArchetypeBand.metres(0.28, 0.28, KETTLEBELL_BELL, true),
    diameter: AutoMovieArchetypeBand.metres(0.21, 0.21, KETTLEBELL_BELL, true),
    handleDiameter: AutoMovieArchetypeBand.metres(
      0.033,
      0.035,
      KETTLEBELL_BELL,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      32,
      "an estimate of the range a gym carries, from the lightest common bell to the heaviest the sport lifts; the rule's text was not read",
      true,
    ),
  },
};
