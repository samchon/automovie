import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDiveMask } from "../../../../../templates/props/AutoMovieArchetypeDiveMask";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { DIVE_MASK_UNITS } from "./DIVE_MASK_UNITS";

type Dimension = AutoMovieArchetypeDiveMask.Dimension;

/** The lens must leave a clear opening inside the four strips and room for the seat. */
export const DIVE_MASK_DRAW = {
  family: "diveMask",
  units: DIVE_MASK_UNITS,
  limits: {
    width: authoredLimit("m", "Supply dive mask lens width in metres."),
    height: authoredLimit("m", "Supply dive mask lens height in metres."),
    lensDepth: authoredLimit("m", "The lens and its frame have a depth."),
    skirtDepth: authoredLimit("m", "The skirt stands off the lens round the face."),
    skirtThickness: authoredLimit("m", "The skirt has a thickness."),
    strapReach: authoredLimit("m", "The strap goes behind a head."),
    strapHeight: authoredLimit("m", "The strap has a height."),
    strapThickness: authoredLimit("m", "The strap has a thickness."),
    seatDepth: {
      ...authoredLimit<Dimension>("m", "The face seats inside the skirt."),
      maximum: "skirtDepth",
    },
    noseReach: authoredLimit("m", "The nose stands before the face."),
  },
  constraints: [
    {
      terms: { height: 1, strapHeight: -1 },
      minimum: 0,
      reason: "The strap meets the skirt's sides.",
    },
    {
      terms: { height: 0.5, skirtThickness: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The skirt is open to the face.",
    },
    {
      terms: { width: 0.5, skirtThickness: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The skirt is open to the face from side to side.",
    },
  ],
} satisfies IAutoMovieModelDraw<Dimension>;
