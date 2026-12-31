import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { CRUTCH_SOURCE } from "../mobility-aid-geometry/CRUTCH_SOURCE";

/** The measured adjustment envelope of the selected object. */
export const CRUTCH_BANDS: Readonly<
  Record<"height", IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeDraw.band("m", 
    0.75692, // 29.8 in
    0.9652, // 38 in
    CRUTCH_SOURCE,
  ),
};
