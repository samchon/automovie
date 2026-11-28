import type { IAutoMovieViolationCollector } from "./IAutoMovieViolationCollector";

/** Sink that supports only appending canonical violations. */
export type IAutoMovieViolationAppendSink = Pick<
  IAutoMovieViolationCollector,
  "push"
>;

export namespace IAutoMovieViolationAppendSink {
  export type IDirection = Pick<
    IAutoMovieViolationCollector,
    "push" | "direction"
  >;

  export type IPositive = Pick<
    IAutoMovieViolationCollector,
    "push" | "positive"
  >;

  /** Sink that reads its items and checks positive values and non-empty text. */
  export type IPositiveTextItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "nonEmpty"
  >;

  export type IPositiveRangeItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "range"
  >;

  export type IPlacementItems = Pick<
    IAutoMovieViolationCollector,
    "items" | "push" | "positive" | "unitQuaternion"
  >;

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
