import type { IAutoMovieMotionHumanCueSectionMetres } from "./IAutoMovieMotionHumanCueSectionMetres";

/**
 * {@link IAutoMovieMotionHumanCueSectionMetres} as saved before its `type` tag.
 */
export interface IAutoMovieMotionHumanCueSavedSectionMetres extends Omit<
  IAutoMovieMotionHumanCueSectionMetres,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
