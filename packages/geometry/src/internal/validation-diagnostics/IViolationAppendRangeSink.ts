import type { IAutoMovieViolationCollector } from "@automovie/interface";

/** Sink that appends violations and checks inclusive numeric ranges. */
export type IViolationAppendRangeSink = Pick<
  IAutoMovieViolationCollector,
  "push" | "range"
>;
