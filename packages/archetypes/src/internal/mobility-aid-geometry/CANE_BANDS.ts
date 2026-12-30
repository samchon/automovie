import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { CANE_SOURCE } from "./CANE_SOURCE";

/** The band of each of a cane's free dimensions. */
export const CANE_BANDS: Readonly<
  Record<"height" | "diameter", IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.762, // 30 in
    0.9906, // 39 in
    CANE_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.value(
    "m",
    0.01905, // 0.75 in
    CANE_SOURCE,
  ),
};
