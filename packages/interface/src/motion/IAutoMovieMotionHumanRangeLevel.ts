import type { AutoMovieMotionHumanRangeLevel } from "./AutoMovieMotionHumanRangeLevel";

/** A named level alone. */
export interface IAutoMovieMotionHumanRangeLevel {
  /** Discriminant of the bare level. */
  type: "level";

  /** The level. */
  level: AutoMovieMotionHumanRangeLevel;

  /** Never present: a bare level is unscaled. */
  scale?: never;

  /** Never present: a level states no explicit degrees. */
  degrees?: never;

  /** Never present: a level needs no citation. */
  source?: never;
}
