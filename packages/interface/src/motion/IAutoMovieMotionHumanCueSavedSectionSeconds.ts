import type { IAutoMovieMotionHumanCueSectionSeconds } from "./IAutoMovieMotionHumanCueSectionSeconds";

/**
 * {@link IAutoMovieMotionHumanCueSectionSeconds} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanCueSavedSectionSeconds extends Omit<
  IAutoMovieMotionHumanCueSectionSeconds,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
