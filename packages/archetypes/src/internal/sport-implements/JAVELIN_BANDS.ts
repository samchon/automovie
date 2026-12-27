import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { noted } from "../authored-measures/noted";

/**
 * The World Athletics rule as read.
 */
const JAVELIN_RULE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Athletics Competition and Technical Rules, 2020 edition",
  address: "https://athletics.lv/file/download/61151",
  reads: "Technical Rule 38.7 to 38.13, the javelin",
};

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
      noted(JAVELIN_RULE_SOURCE, "the men's 2.60 to 2.70 m long"),
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      noted(
        JAVELIN_RULE_SOURCE,
        "the men's shaft 25 to 30 mm across at its thickest",
      ),
    ),
    balance: AutoMovieArchetypeBand.metres(
      0.9,
      1.06,
      noted(
        JAVELIN_RULE_SOURCE,
        "the men's centre of gravity 0.90 to 1.06 m from the point",
      ),
    ),
  },
  women: {
    length: AutoMovieArchetypeBand.metres(
      2.2,
      2.3,
      noted(JAVELIN_RULE_SOURCE, "the women's 2.20 to 2.30 m long"),
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.02,
      0.025,
      noted(
        JAVELIN_RULE_SOURCE,
        "the women's shaft 20 to 25 mm across at its thickest",
      ),
    ),
    balance: AutoMovieArchetypeBand.metres(
      0.8,
      0.92,
      noted(
        JAVELIN_RULE_SOURCE,
        "the women's centre of gravity 0.80 to 0.92 m from the point",
      ),
    ),
  },
};
