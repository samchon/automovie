import type { IAutoMovieModelPart, IAutoMoviePhysicalShape } from "@automovie/interface";

/** Resolve the current part solids, then read owned output records. */
export type Reader = (
  posed: readonly IAutoMovieModelPart[],
  source: readonly IAutoMovieModelPart[],
  hasSpans?: boolean,
) => () => IAutoMoviePhysicalShape[];
