import type { IAutoMovieViolationCollector } from "@automovie/interface";

/** Sink that appends range findings and exposes its ordered finding list. */
export type IViolationAppendRangeItemsSink = Pick<
  IAutoMovieViolationCollector,
  "items" | "push" | "range"
>;
