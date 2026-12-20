import type { IAutoMovieShotHold } from "./IAutoMovieShotHold";
import type { IAutoMovieShotTrack } from "./IAutoMovieShotTrack";

/** Evaluation time for placement before any push. Blender constraint.cc:1611–1651. */
export type IAutoMovieShotSolve = IAutoMovieShotTrack | IAutoMovieShotHold;
