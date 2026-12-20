import type { IAutoMoviePerformanceDisplaySite } from "../../motion";
import type { IAutoMovieShotTargetOffset } from "./IAutoMovieShotTargetOffset";

/** Aim at a site after skinning and contact corrections. */
export interface IAutoMovieShotTargetDisplaySite
  extends IAutoMoviePerformanceDisplaySite, IAutoMovieShotTargetOffset {}
