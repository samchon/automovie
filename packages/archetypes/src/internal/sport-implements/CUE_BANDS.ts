import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/**
 * The weight read.
 */
const CUE_WEIGHT_SOURCE: string = 'Viking support: "The standard weight range is 18 to 21oz." (https://www.vikingcue.com/support/); McDermott FAQ: 18 to 21 oz (https://www.mcdermottcue.com/faq.php)';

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
