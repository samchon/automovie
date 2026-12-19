import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/**
 * A loose mattress's sizes by the UK bed size it fits, metres, the default
 * first: the National Bed Federation's "single 90 x 190 cm" and "double 135 x
 * 190 cm"
 * (https://bedadvice.co.uk/bed-talk/bed-sizes-uk-bed-and-mattress-size-guide/).
 */
export const MATTRESS_SIZES: Readonly<
  Record<
    AutoMovieArchetypeBed.Mattress,
    IAutoMovieModelOption<AutoMovieArchetypeBed.Dimension>
  >
> = {
  single: { figures: { width: 0.9, length: 1.9 } },
  double: { figures: { width: 1.35, length: 1.9 } },
};
