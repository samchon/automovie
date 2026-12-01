import type { IAutoMovieMotionHumanCueSectionMetres } from "./IAutoMovieMotionHumanCueSectionMetres";

export interface IAutoMovieMotionHumanCueSavedSectionMetres extends Omit<
  IAutoMovieMotionHumanCueSectionMetres,
  "type"
> {
  type?: never;
}
