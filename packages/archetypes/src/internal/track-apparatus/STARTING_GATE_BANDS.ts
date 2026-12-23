import type { IAutoMovieModelBand } from "@automovie/interface";

import { STARTING_GATE_MOST_STALLS } from "./STARTING_GATE_MOST_STALLS";

/** The supported stall counts. */
export const STARTING_GATE_BANDS: Readonly<
  Record<"stalls", IAutoMovieModelBand>
> = {
  stalls: {
    minimum: 1,
    maximum: STARTING_GATE_MOST_STALLS,
    unit: "",
    whole: true,
    source:
      "US RE40763, Horse race starting gate (https://patents.google.com/patent/USRE40763): up to twenty stalls for racing gates",
  },
};
