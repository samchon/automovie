import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/** The reach range of a handle that stands on a stile, above the floor. */
export const WINDOW_HANDLE: IAutoMovieModelBand = AutoMovieArchetypeBand.metres(
  ADA_RANGES.reach.low,
  ADA_RANGES.reach.high,
  ADA_RANGES.reach.source,
);
