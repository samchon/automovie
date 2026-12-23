import type { IAutoMovieSolidHostAtlas } from "./IAutoMovieSolidHostAtlas";
import type { IAutoMovieSolidHostSurface } from "./IAutoMovieSolidHostSurface";

/**
 * The host of a solid join, intersection or shared curve, selected by `type`:
 * one surface or an atlas of an already merged solid's faces. The owner
 * converts a surface to an atlas of one face whose region is its whole chart.
 */
export type IAutoMovieSolidHost =
  | IAutoMovieSolidHostSurface
  | IAutoMovieSolidHostAtlas;
