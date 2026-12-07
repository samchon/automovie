import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/**
 * The band of a handle that stands at a height of its own, on a stile.
 */
export const WINDOW_HANDLE: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.95,
  ADA_RANGES.reach.high,
  `${ADA_RANGES.reach.source}; the part of the range above the sill`,
);
