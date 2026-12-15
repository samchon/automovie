import type { IAutoMovieMotionHumanConduct } from "@automovie/interface";

import { AutoMovieMotionHumanInstrumentStroke } from "../../primitives/human/authoring";

/** Rudolf's beat order with provisional distances from the figure's centre. */
export const HUMAN_CONDUCTING_FIGURES: Readonly<
  Record<
    IAutoMovieMotionHumanConduct.Meter,
    AutoMovieMotionHumanInstrumentStroke.IBeatFigure["ictuses"]
  >
> = {
  "2/4": [
    { inward: 0, up: -1 },
    { inward: -0.2, up: -0.4 },
  ],
  "3/4": [
    { inward: 0, up: -1 },
    { inward: -1, up: -0.6 },
    { inward: -0.3, up: -0.2 },
  ],
  "4/4": [
    { inward: 0, up: -1 },
    { inward: 1, up: -0.6 },
    { inward: -1, up: -0.6 },
    { inward: -0.3, up: -0.2 },
  ],
};
