import type { IAutoMoviePerformancePart } from "../../motion";
import type { IAutoMovieShotTargetOffset } from "./IAutoMovieShotTargetOffset";

/** Aim at a rigid part origin or named feature. */
export interface IAutoMovieShotTargetPart
  extends IAutoMoviePerformancePart, IAutoMovieShotTargetOffset {}
