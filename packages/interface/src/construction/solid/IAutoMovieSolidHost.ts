import type { IAutoMovieSolidAtlas } from "./IAutoMovieSolidAtlas";
import type { IAutoMovieSolidHostAtlas } from "./IAutoMovieSolidHostAtlas";
import type { IAutoMovieSolidHostSurface } from "./IAutoMovieSolidHostSurface";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/**
 * The host of a solid join, intersection or shared curve, selected by `type`:
 * one surface or an atlas of an already merged solid's faces. The owner
 * converts a surface to an atlas of one face whose region is its whole chart.
 */
export type IAutoMovieSolidHost =
  | IAutoMovieSolidHostSurface
  | IAutoMovieSolidHostAtlas;

/** Host variants and their accepted input spellings. */
export namespace IAutoMovieSolidHost {
  /**
   * A tagged host, or the earlier untagged surface or atlas. An untagged host
   * with a `jet` reader is a surface; otherwise it is an atlas.
   */
  export type IInput =
    | IAutoMovieSolidHost
    | IAutoMovieSolidSurface
    | IAutoMovieSolidAtlas;
}
