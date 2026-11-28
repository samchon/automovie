import type { IAutoMovieSolidAtlas } from "./IAutoMovieSolidAtlas";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/**
 * The host of a solid join, intersection or shared curve, selected by `type`:
 * one surface or an atlas of an already merged solid's faces. The owner
 * converts a surface to an atlas of one face whose region is its whole chart.
 */
export type IAutoMovieSolidHost =
  | IAutoMovieSolidHost.ISurface
  | IAutoMovieSolidHost.IAtlas;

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

  /** One surface as the host. */
  export interface ISurface {
    /** Discriminator of a surface host. */
    type: "surface";

    /** The host surface. */
    surface: IAutoMovieSolidSurface;
  }

  /** An atlas of faces as the host. */
  export interface IAtlas {
    /** Discriminator of an atlas host. */
    type: "atlas";

    /** The host atlas. */
    atlas: IAutoMovieSolidAtlas;
  }
}
