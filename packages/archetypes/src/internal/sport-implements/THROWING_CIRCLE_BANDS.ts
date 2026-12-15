import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeThrowingCircle } from "../../sport/field/AutoMovieArchetypeThrowingCircle";
import { THROWING_CIRCLE_MASS } from "../track-apparatus/THROWING_CIRCLE_MASS";
import { THROWING_CIRCLE_RULES_SOURCE } from "../track-apparatus/THROWING_CIRCLE_RULES_SOURCE";

/** The bands of each throwing circle event. */
export const THROWING_CIRCLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeThrowingCircle.Event,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeThrowingCircle.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  shot: {
    diameter: AutoMovieArchetypeBand.metres(
      2.13,
      2.14,
      THROWING_CIRCLE_RULES_SOURCE,
    ),
    mass: THROWING_CIRCLE_MASS,
  },
  hammer: {
    diameter: AutoMovieArchetypeBand.metres(
      2.13,
      2.14,
      THROWING_CIRCLE_RULES_SOURCE,
    ),
    mass: THROWING_CIRCLE_MASS,
  },
  discus: {
    diameter: AutoMovieArchetypeBand.metres(
      2.495,
      2.505,
      THROWING_CIRCLE_RULES_SOURCE,
    ),
    mass: THROWING_CIRCLE_MASS,
  },
  javelin: {
    width: AutoMovieArchetypeBand.metres(4, 4, THROWING_CIRCLE_RULES_SOURCE),
    radius: AutoMovieArchetypeBand.metres(8, 8, THROWING_CIRCLE_RULES_SOURCE),
    mass: THROWING_CIRCLE_MASS,
  },
};
