import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/**
 * A loose mattress's sizes by the UK bed size it fits, metres.
 *
 * @reference National Bed Federation, UK bed and mattress size guide,
 *   https://bedadvice.co.uk/bed-talk/bed-sizes-uk-bed-and-mattress-size-guide/:
 *   the single's 90 x 190 cm and the double's 135 x 190 cm, taken unchanged.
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
