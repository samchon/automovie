import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { DRINKWARE_BAR_SOURCE } from "./DRINKWARE_BAR_SOURCE";
import { DRINKWARE_FINGER_SOURCE } from "./DRINKWARE_FINGER_SOURCE";

/**
 * A mug's and a cup's handle bands: the loop admitting the women's to the men's
 * two fingers, and the industrial-handle analogue bar.
 *
 * The women's index and middle fingers are 16.48 and 16.1 mm wide at their
 * second joint from the tip and the men's 17.98 and 17.93 mm. The thicker of the
 * two, the middle finger, is 59.28 and 64.45 mm round there.
 */
export const DRINKWARE_LOOP: Readonly<
  Record<
    "handleDiameter" | "handleOpening" | "handleLoop",
    IAutoMovieModelBand
  >
> = {
  handleDiameter: AutoMovieArchetypeBand.metres(
    0.008,
    0.016,
    DRINKWARE_BAR_SOURCE,
    true,
  ),
  handleOpening: AutoMovieArchetypeBand.metres(
    Math.sqrt(59.28 ** 2 / 4 - 16.1 ** 2) / 1000,
    Math.sqrt(64.45 ** 2 / 4 - 17.93 ** 2) / 1000,
    `${DRINKWARE_FINGER_SOURCE}: the thicker finger's depth, the square root of its girth squared over four less its breadth squared`,
  ),
  handleLoop: AutoMovieArchetypeBand.metres(
    (16.48 + 16.1) / 1000,
    (17.98 + 17.93) / 1000,
    `${DRINKWARE_FINGER_SOURCE}: the two fingers' breadths side by side`,
  ),
};
