import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { STYLUS_TRAVEL_SOURCE } from "./STYLUS_TRAVEL_SOURCE";

/** The measured range a seed draws from, whichever pen it is. */
export const STYLUS_BANDS: Readonly<
  Record<"buttonTravel", IAutoMovieModelBand>
> = {
  buttonTravel: AutoMovieArchetypeDraw.band("m", 
    0.00015,
    0.00045,
    STYLUS_TRAVEL_SOURCE,
  ),
};
