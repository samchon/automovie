import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";

/**
 * The World Athletics rule as read.
 */
const SHOT_RULE_SOURCE: string = "World Athletics Competition and Technical Rules, 2020 edition (https://athletics.lv/file/download/61151), Technical Rule 33.5, the shot";

/** The band of each shot dimension, by kind. */
export const SHOT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeShot.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeShot.Dimension, IAutoMovieModelBand>>>
  >
> = {
  men: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.11,
      0.13,
      `${SHOT_RULE_SOURCE}: the men's 110 to 130 mm across`,
    ),
  },
  women: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.095,
      0.11,
      `${SHOT_RULE_SOURCE}: the women's 95 to 110 mm across`,
    ),
  },
};
