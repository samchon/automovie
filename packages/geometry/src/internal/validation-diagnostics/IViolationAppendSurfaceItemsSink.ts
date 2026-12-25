import type { IAutoMovieViolationCollector } from "@automovie/interface";

/** Sink for procedural-surface findings that also exposes prior findings. */
export type IViolationAppendSurfaceItemsSink = Pick<
  IAutoMovieViolationCollector,
  "items" | "push" | "positive" | "range" | "direction"
>;
