import type { IAutoMoviePerformanceSite } from "../../motion";
import type { IAutoMovieShotTargetOffset } from "./IAutoMovieShotTargetOffset";

/** Aim at a material site before display corrections. */
export interface IAutoMovieShotTargetSite
  extends IAutoMoviePerformanceSite, IAutoMovieShotTargetOffset {}
