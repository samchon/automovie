import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** Limits of an authored handheld microphone that are more than above zero. */
export const HANDHELD_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  head: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "length",
    open: "both",
    source: "The grille leaves a handle behind it.",
  },
  tail: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "head",
    open: "minimum",
    source: "The microphone lies on its grille, the handle no wider than it.",
  },
};
