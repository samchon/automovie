import type { IAutoMovieMotionHumanBowViolinParams } from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke } from "../../primitives/human/authoring";

/** Provisional frog-to-tip shares for both stroke directions. */
export const HUMAN_BOW_TRAVEL: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanBowViolinParams["direction"]>,
    AutoMovieMotionHumanInstrumentStroke.IBowHair["travel"]
  >
> = {
  down: [0.18, 0.42],
  up: [0.42, 0.18],
};
