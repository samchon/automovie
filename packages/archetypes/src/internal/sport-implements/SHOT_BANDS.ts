import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeShot } from "../../models/sport/equipment/AutoMovieArchetypeShot";
import { SHOT_RULE_SOURCE } from "./SHOT_RULE_SOURCE";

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
    mass: AutoMovieArchetypeBand.of(
      "kg",
      7.26,
      7.26,
      `${SHOT_RULE_SOURCE}: the men's at least 7.26 kg for admission, the minimum the model takes`,
    ),
  },
  women: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.095,
      0.11,
      `${SHOT_RULE_SOURCE}: the women's 95 to 110 mm across`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4,
      4,
      `${SHOT_RULE_SOURCE}: the women's at least 4 kg for admission, the minimum the model takes`,
    ),
  },
};
