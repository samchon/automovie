import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/**
 * The band of a handle that stands at a height of its own, on a stile.
 */
export const WINDOW_HANDLE: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  0.95,
  ADA_RANGES.reach.high,
  `${ADA_RANGES.reach.source}; the part of the range above the sill`,
);
