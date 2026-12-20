import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { DISCUS_RULE_SOURCE } from "./DISCUS_RULE_SOURCE";

/** The band of each discus dimension, by kind. */
export const DISCUS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeDiscus.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeDiscus.Dimension, IAutoMovieModelBand>>>
  >
> = {
  men: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.219,
      0.221,
      `${DISCUS_RULE_SOURCE}: the men's 219 to 221 mm across`,
    ),
    thickness: AutoMovieArchetypeBand.of(
      "m",
      0.044,
      0.046,
      `${DISCUS_RULE_SOURCE}: the men's 44 to 46 mm thick at the centre`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2,
      2,
      `${DISCUS_RULE_SOURCE}: the men's at least 2 kg for admission, the minimum the model takes`,
    ),
  },
  women: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.18,
      0.182,
      `${DISCUS_RULE_SOURCE}: the women's 180 to 182 mm across`,
    ),
    thickness: AutoMovieArchetypeBand.of(
      "m",
      0.037,
      0.039,
      `${DISCUS_RULE_SOURCE}: the women's 37 to 39 mm thick at the centre`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1,
      1,
      `${DISCUS_RULE_SOURCE}: the women's at least 1 kg for admission, the minimum the model takes`,
    ),
  },
};
