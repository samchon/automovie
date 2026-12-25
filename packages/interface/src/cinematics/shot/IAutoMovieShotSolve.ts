import type { IAutoMovieShotHold } from "./IAutoMovieShotHold";
import type { IAutoMovieShotTrack } from "./IAutoMovieShotTrack";

/** Evaluation time for placement before any push. */
export type IAutoMovieShotSolve = IAutoMovieShotTrack | IAutoMovieShotHold;
