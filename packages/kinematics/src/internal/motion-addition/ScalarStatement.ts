import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingCurve,
} from "@automovie/interface";

/** A number, or one that changes over keys, after its terms were read. */
export type ScalarStatement = number | AutoMovieResolvedNumbers<IAutoMovieStagingCurve>;
