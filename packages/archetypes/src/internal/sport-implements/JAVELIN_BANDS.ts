import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_RULE_SOURCE } from "./JAVELIN_RULE_SOURCE";

/** The band of each free javelin dimension, by category. */
export const JAVELIN_BANDS: Readonly<
  Record<
    AutoMovieArchetypeJavelin.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeJavelin.Dimension, IAutoMovieModelBand>>>
  >
> = {
  men: {
    length: AutoMovieArchetypeBand.metres(
      2.6,
      2.7,
      `${JAVELIN_RULE_SOURCE}: the men's 2.60 to 2.70 m long`,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      `${JAVELIN_RULE_SOURCE}: the men's shaft 25 to 30 mm across at its thickest`,
    ),
    balance: AutoMovieArchetypeBand.metres(
      0.9,
      1.06,
      `${JAVELIN_RULE_SOURCE}: the men's centre of gravity 0.90 to 1.06 m from the point`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.8,
      0.8,
      `${JAVELIN_RULE_SOURCE}: the men's at least 800 g for admission, the minimum the model takes`,
    ),
  },
  women: {
    length: AutoMovieArchetypeBand.metres(
      2.2,
      2.3,
      `${JAVELIN_RULE_SOURCE}: the women's 2.20 to 2.30 m long`,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.02,
      0.025,
      `${JAVELIN_RULE_SOURCE}: the women's shaft 20 to 25 mm across at its thickest`,
    ),
    balance: AutoMovieArchetypeBand.metres(
      0.8,
      0.92,
      `${JAVELIN_RULE_SOURCE}: the women's centre of gravity 0.80 to 0.92 m from the point`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.6,
      0.6,
      `${JAVELIN_RULE_SOURCE}: the women's at least 600 g for admission, the minimum the model takes`,
    ),
  },
};
