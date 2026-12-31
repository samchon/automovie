import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../../../templates/props/AutoMovieArchetypeFaceMask";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FACE_MASK_UNITS } from "./FACE_MASK_UNITS";

/** The skin of a mask must fit inside its front-to-back depth. */
export const FACE_MASK_DRAW = {
  family: "faceMask",
  units: FACE_MASK_UNITS,
  limits: authoredLimits(FACE_MASK_UNITS, {
    width: "A mask has a width.",
    height: "A mask has a height.",
    depth: "A mask stands off the face.",
    thickness: "The cloth has a thickness.",
    loopReach: "An ear loop reaches back from the mask.",
    mass: "A weighed mask.",
  }),
  constraints: [
    {
      terms: { depth: 1, thickness: -1 },
      minimum: 0,
      reason: "The mask is a cup with a wall as thick as its cloth.",
    },
  ],
} satisfies IAutoMovieModelDraw<AutoMovieArchetypeFaceMask.Dimension>;
