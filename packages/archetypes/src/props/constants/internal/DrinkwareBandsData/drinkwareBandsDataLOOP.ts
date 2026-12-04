import { AutoMovieArchetypeBand } from "../../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../../core/IAutoMovieArchetypeBand";

import { BAR } from "./BAR";
import { loop } from "./loop";
import { FINGER_SOURCE } from "./FINGER_SOURCE";

/*
 * A mug's and a cup's handle bands: the loop admitting the women's to the men's
 * two fingers, and the industrial-handle analogue bar.
 */
const LOOP: Readonly<
  Record<
    "handleDiameter" | "handleOpening" | "handleLoop",
    IAutoMovieArchetypeBand
  >
> = {
  handleDiameter: AutoMovieArchetypeBand.metres(0.008, 0.016, BAR, true),
  handleOpening: AutoMovieArchetypeBand.metres(
    loop(0).deep,
    loop(1).deep,
    `${FINGER_SOURCE}: the thicker finger's depth, the square root of its girth squared over four less its breadth squared`,
  ),
  handleLoop: AutoMovieArchetypeBand.metres(
    loop(0).tall,
    loop(1).tall,
    `${FINGER_SOURCE}: the two fingers' breadths side by side`,
  ),
};

export { LOOP as drinkwareBandsDataLOOP };
