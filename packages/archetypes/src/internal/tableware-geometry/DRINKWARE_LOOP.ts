import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { DRINKWARE_BAR_SOURCE } from "./DRINKWARE_BAR_SOURCE";
import { DRINKWARE_FINGER_SOURCE } from "./DRINKWARE_FINGER_SOURCE";
import { drinkwareFingerLoop } from "./drinkwareFingerLoop";

/**
 * A mug's and a cup's handle bands: the loop admitting the women's to the men's
 * two fingers, and the industrial-handle analogue bar.
 */
export const DRINKWARE_LOOP: Readonly<
  Record<
    "handleDiameter" | "handleOpening" | "handleLoop",
    IAutoMovieArchetypeBand
  >
> = {
  handleDiameter: AutoMovieArchetypeBand.metres(
    0.008,
    0.016,
    DRINKWARE_BAR_SOURCE,
    true,
  ),
  handleOpening: AutoMovieArchetypeBand.metres(
    drinkwareFingerLoop(0).deep,
    drinkwareFingerLoop(1).deep,
    `${DRINKWARE_FINGER_SOURCE}: the thicker finger's depth, the square root of its girth squared over four less its breadth squared`,
  ),
  handleLoop: AutoMovieArchetypeBand.metres(
    drinkwareFingerLoop(0).tall,
    drinkwareFingerLoop(1).tall,
    `${DRINKWARE_FINGER_SOURCE}: the two fingers' breadths side by side`,
  ),
};
