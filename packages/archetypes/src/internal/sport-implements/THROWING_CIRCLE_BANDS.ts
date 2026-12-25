import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";

/**
 * The rules the figures come from.
 */
const THROWING_CIRCLE_RULES_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Athletics Technical Rules (2020 edition)",
  address: "https://athletics.lv/file/download/61151",
  reads: "TR32.7: a throwing circle's inside diameter 2.135 m for the shot and the hammer and 2.50 m for the discus, each within 5 mm; TR32.9: the javelin runway at least 30 m and where conditions permit 36.50 m long, 4 m wide, ending in an arc of 8 m radius",
};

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
    length: AutoMovieArchetypeBand.metres(
      30,
      36.5,
      THROWING_CIRCLE_RULES_SOURCE,
    ),
  },
};
