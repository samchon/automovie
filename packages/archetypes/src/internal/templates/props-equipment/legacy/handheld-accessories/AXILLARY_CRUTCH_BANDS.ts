import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AXILLARY_CRUTCH_LENGTH_SOURCE } from "../mobility-aid-geometry/AXILLARY_CRUTCH_LENGTH_SOURCE";

/** The sourced bands. */
export const AXILLARY_CRUTCH_BANDS: Readonly<
  Record<"length", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeDraw.band("m", 
    1.143, // 45 in
    1.5494, // 61 in
    AXILLARY_CRUTCH_LENGTH_SOURCE,
  ),
};
