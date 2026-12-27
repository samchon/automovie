import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { noted } from "../authored-measures/noted";

/**
 * The World Athletics rule as read.
 */
const DISCUS_RULE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Athletics Competition and Technical Rules, 2020 edition",
  address: "https://athletics.lv/file/download/61151",
  reads: "Technical Rule 34.1 and 34.2, the discus",
};

/** The flat middle and the metal rim, which both categories share. */
const SHARED: Readonly<
  Partial<Record<AutoMovieArchetypeDiscus.Dimension, IAutoMovieModelBand>>
> = {
  flat: AutoMovieArchetypeBand.metres(
    0.05,
    0.057,
    noted(DISCUS_RULE_SOURCE, "the flat centre 50 to 57 mm across"),
  ),
  rim: AutoMovieArchetypeBand.metres(
    0.012,
    0.013,
    noted(
      DISCUS_RULE_SOURCE,
      "the metal rim 12 to 13 mm thick 6 mm from its edge",
    ),
  ),
};

/** The band of each discus dimension, by kind. */
export const DISCUS_BANDS: Readonly<
  Record<
    AutoMovieArchetypeDiscus.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeDiscus.Dimension, IAutoMovieModelBand>>>
  >
> = {
  men: {
    ...SHARED,
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.219,
      0.221,
      noted(DISCUS_RULE_SOURCE, "the men's 219 to 221 mm across"),
    ),
    thickness: AutoMovieArchetypeBand.of(
      "m",
      0.044,
      0.046,
      noted(DISCUS_RULE_SOURCE, "the men's 44 to 46 mm thick at the centre"),
    ),
  },
  women: {
    ...SHARED,
    diameter: AutoMovieArchetypeBand.of(
      "m",
      0.18,
      0.182,
      noted(DISCUS_RULE_SOURCE, "the women's 180 to 182 mm across"),
    ),
    thickness: AutoMovieArchetypeBand.of(
      "m",
      0.037,
      0.039,
      noted(DISCUS_RULE_SOURCE, "the women's 37 to 39 mm thick at the centre"),
    ),
  },
};
