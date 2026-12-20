import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { FINGER_RING_SIZE_SOURCE } from "./FINGER_RING_SIZE_SOURCE";

/** The band of each free dimension. */
export const FINGER_RING_BANDS: Readonly<
  Record<"circumference", IAutoMovieModelBand>
> = {
  circumference: AutoMovieArchetypeBand.metres(
    0.049,
    0.072,
    FINGER_RING_SIZE_SOURCE,
  ),
};
