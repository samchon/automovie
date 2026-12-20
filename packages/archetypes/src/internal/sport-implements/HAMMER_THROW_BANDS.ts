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
    length: AutoMovieArchetypeBand.of(
      "m",
      1.215,
      1.215,
      `${HAMMER_THROW_RULE_SOURCE}: the men's at most 1215 mm measured from the inside of the handle, the limit the model takes`,
    ),
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.11,
      0.13,
      `${HAMMER_THROW_RULE_SOURCE}: the men's head 110 to 130 mm across`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      7.26,
      7.26,
      `${HAMMER_THROW_RULE_SOURCE}: the men's at least 7.26 kg for admission, the minimum the model takes`,
    ),
  },
  women: {
    length: AutoMovieArchetypeBand.of(
      "m",
      1.195,
      1.195,
      `${HAMMER_THROW_RULE_SOURCE}: the women's at most 1195 mm measured from the inside of the handle, the limit the model takes`,
    ),
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.095,
      0.11,
      `${HAMMER_THROW_RULE_SOURCE}: the women's head 95 to 110 mm across`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4,
      4,
      `${HAMMER_THROW_RULE_SOURCE}: the women's at least 4 kg for admission, the minimum the model takes`,
    ),
  },
};
