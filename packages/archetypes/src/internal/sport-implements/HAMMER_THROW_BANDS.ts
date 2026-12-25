import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { noted } from "../authored-measures/noted";

/**
 * The World Athletics rule as read.
 */
const HAMMER_THROW_RULE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Athletics Competition and Technical Rules, 2020 edition",
  address: "https://athletics.lv/file/download/61151",
  reads: "Technical Rule 36.4 to 36.8, the hammer",
};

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
      noted(HAMMER_THROW_RULE_SOURCE, "the men's head 110 to 130 mm across"),
    ),
  },
  women: {
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.095,
      0.11,
      noted(HAMMER_THROW_RULE_SOURCE, "the women's head 95 to 110 mm across"),
    ),
  },
};
