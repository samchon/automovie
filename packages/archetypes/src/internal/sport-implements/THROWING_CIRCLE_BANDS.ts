import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_RULES_SOURCE } from "../track-apparatus/THROWING_CIRCLE_RULES_SOURCE";

/** The bands of each throwing circle event. */
export const THROWING_CIRCLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeThrowingCircle.Event,
    Readonly<
      Partial<Record<AutoMovieArchetypeThrowingCircle.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  shot: {
    diameter: AutoMovieArchetypeBand.metres(
      2.13,
      2.14,
      THROWING_CIRCLE_RULES_SOURCE,
    ),

  },
  hammer: {
    diameter: AutoMovieArchetypeBand.metres(
      2.13,
      2.14,
      THROWING_CIRCLE_RULES_SOURCE,
    ),

  },
  discus: {
    diameter: AutoMovieArchetypeBand.metres(
      2.495,
      2.505,
      THROWING_CIRCLE_RULES_SOURCE,
    ),

  },
  javelin: {
    width: AutoMovieArchetypeBand.metres(4, 4, THROWING_CIRCLE_RULES_SOURCE),
    radius: AutoMovieArchetypeBand.metres(8, 8, THROWING_CIRCLE_RULES_SOURCE),

  },
};
