import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { FINGER_RING_SIZE_SOURCE } from "./FINGER_RING_SIZE_SOURCE";

/** The band of each free dimension. */
export const FINGER_RING_BANDS: Readonly<
  Record<"circumference", IAutoMovieModelBand>
> = {
  circumference: AutoMovieArchetypeDraw.band("m", 
    0.041,
    0.076,
    FINGER_RING_SIZE_SOURCE,
  ),
};
