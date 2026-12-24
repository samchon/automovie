import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_RULE_SOURCE } from "./HAMMER_THROW_RULE_SOURCE";

/** The band of each free hammer dimension, by category. */
export const HAMMER_THROW_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHammerThrow.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeHammerThrow.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  men: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.11,
      0.13,
      `${HAMMER_THROW_RULE_SOURCE}: the men's head 110 to 130 mm across`,
    ),
  },
  women: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.095,
      0.11,
      `${HAMMER_THROW_RULE_SOURCE}: the women's head 95 to 110 mm across`,
    ),
  },
};
