import type { AutoMovieMotionHumanRangeLevel } from "./AutoMovieMotionHumanRangeLevel";

/**
 * A named level alone.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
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
