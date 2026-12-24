import type { AutoMovieStagingRank } from "@automovie/interface";

import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";

/** The ranks that `AutoMovieStagingRank` states for wishes without one. */
export const DEFAULT_RANKS: Readonly<
  Record<AutoMovieKinematicsStagingReading.IRankProps["of"], AutoMovieStagingRank>
> = { relation: 100, clearance: 200, balance: 300, other: 1000 };
