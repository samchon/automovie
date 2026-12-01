import type { IAutoMovieViolationCollector } from "./IAutoMovieViolationCollector";

/** Sink that supports only appending canonical violations. */
export type IAutoMovieViolationAppendSink = Pick<
  IAutoMovieViolationCollector,
  "push"
>;

/** Violation sinks that combine field checks. */
export namespace IAutoMovieViolationAppendSink {
  /** Sink that appends violations and checks directions. */
  export type IDirection = Pick<
    IAutoMovieViolationCollector,
    "push" | "direction"
  >;

  /** Sink that appends violations and checks positive values. */
  export type IPositive = Pick<
    IAutoMovieViolationCollector,
    "push" | "positive"
  >;

  /** Sink that reads its items and checks positive values and non-empty text. */
  export type IPositiveTextItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "nonEmpty"
  >;

  /** Sink that reads its items and checks positive values and ranges. */
  export type IPositiveRangeItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "range"
  >;

  /** Sink that reads its items and checks positive values and rotations. */
  export type IPlacementItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "unitQuaternion"
  >;

  /**
   * Sink that reads its items and checks positive values, rotations and
   * non-empty text.
   */
  export type IPlacementTextItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "unitQuaternion" | "nonEmpty"
  >;

  /** Sink that checks directions, ranges, rotations and non-empty text. */
  export type IDirectionRangeRotationText = Pick<
    IAutoMovieViolationCollector,
    "push" | "direction" | "range" | "unitQuaternion" | "nonEmpty"
  >;
}
