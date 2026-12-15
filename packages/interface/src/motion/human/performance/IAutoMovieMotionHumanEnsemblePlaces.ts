import type { IAutoMovieMotionHumanEnsembleListPlaces } from "./IAutoMovieMotionHumanEnsembleListPlaces";
import type { IAutoMovieMotionHumanEnsembleRulePlaces } from "./IAutoMovieMotionHumanEnsembleRulePlaces";

/** The members' starting places, tagged: a list by index, or a rule. */
export type IAutoMovieMotionHumanEnsemblePlaces =
  | IAutoMovieMotionHumanEnsembleListPlaces
  | IAutoMovieMotionHumanEnsembleRulePlaces;
