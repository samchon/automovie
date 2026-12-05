import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { DRINKWARE_BANDS_DATA_BAR } from "./DRINKWARE_BANDS_DATA_BAR";
import { loopDrinkwareBandsData } from "./loopDrinkwareBandsData";
import { DRINKWARE_BANDS_DATA_FINGER_SOURCE } from "./DRINKWARE_BANDS_DATA_FINGER_SOURCE";

/**
 * A mug's and a cup's handle bands: the loop admitting the women's to the men's
 * two fingers, and the industrial-handle analogue bar.
 */
export const DRINKWARE_BANDS_DATA_LOOP: Readonly<
  Record<
    "handleDiameter" | "handleOpening" | "handleLoop",
    IAutoMovieArchetypeBand
  >
> = {
  handleDiameter: AutoMovieArchetypeBand.metres(0.008, 0.016, DRINKWARE_BANDS_DATA_BAR, true),
  handleOpening: AutoMovieArchetypeBand.metres(
    loopDrinkwareBandsData(0).deep,
    loopDrinkwareBandsData(1).deep,
    `${DRINKWARE_BANDS_DATA_FINGER_SOURCE}: the thicker finger's depth, the square root of its girth squared over four less its breadth squared`,
  ),
  handleLoop: AutoMovieArchetypeBand.metres(
    loopDrinkwareBandsData(0).tall,
    loopDrinkwareBandsData(1).tall,
    `${DRINKWARE_BANDS_DATA_FINGER_SOURCE}: the two fingers' breadths side by side`,
  ),
};
