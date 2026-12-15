import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeShot } from "../../sport/equipment/AutoMovieArchetypeShot";
import { SHOT_RULE_SOURCE } from "./SHOT_RULE_SOURCE";

/** The band of each shot dimension, by kind. */
export const SHOT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeShot.Kind,
    Readonly<Record<AutoMovieArchetypeShot.Dimension, IAutoMovieArchetypeBand>>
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
