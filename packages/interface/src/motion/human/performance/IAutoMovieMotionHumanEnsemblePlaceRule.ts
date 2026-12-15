import type { IAutoMovieMotionHumanEnsemble } from "./IAutoMovieMotionHumanEnsemble";

/** The starting place of the member at an index, from 0. */
export type IAutoMovieMotionHumanEnsemblePlaceRule = (
  index: number,
) => IAutoMovieMotionHumanEnsemble.IPlace;
