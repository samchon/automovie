import type { IAutoMovieMotionHumanCueSectionSeconds } from "./IAutoMovieMotionHumanCueSectionSeconds";

export interface IAutoMovieMotionHumanCueSavedSectionSeconds extends Omit<
  IAutoMovieMotionHumanCueSectionSeconds,
  "type"
> {
  type?: never;
}
