import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/**
 * The weight read.
 */
const CUE_WEIGHT_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Viking support",
      address: "https://www.vikingcue.com/support/",
      reads: '"The standard weight range is 18 to 21oz."',
    },
    {
      type: "web",
      title: "McDermott FAQ",
      address: "https://www.mcdermottcue.com/faq.php",
      reads: "18 to 21 oz",
    },
  ],
};

/** The band of each cue dimension no butt or shaft gives. */
export const CUE_BANDS: Readonly<
  Partial<Record<Exclude<AutoMovieArchetypeCue.Dimension, "butt" | "tip">, IAutoMovieModelBand>>
> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    18 * AutoMovieArchetypeUnits.OUNCE,
    21 * AutoMovieArchetypeUnits.OUNCE,
    CUE_WEIGHT_SOURCE,
  ),
};
