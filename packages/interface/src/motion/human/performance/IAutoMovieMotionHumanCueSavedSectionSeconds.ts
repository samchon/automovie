import type { IAutoMovieMotionHumanCueSectionSeconds } from "./IAutoMovieMotionHumanCueSectionSeconds";

/**
 * {@link IAutoMovieMotionHumanCueSectionSeconds} as saved before its `type`
 * tag.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanCueSavedSectionSeconds extends Omit<
  IAutoMovieMotionHumanCueSectionSeconds,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
