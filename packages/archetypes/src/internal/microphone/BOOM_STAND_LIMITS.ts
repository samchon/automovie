import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * Geometric limits of the boom stand's authored dimensions that other kinds
 * also state.
 */
export const BOOM_STAND_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  clipWidth: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Width of the clip that holds the microphone on the boom.",
  },
};
