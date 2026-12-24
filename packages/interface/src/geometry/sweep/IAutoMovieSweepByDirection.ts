import type { IAutoMovieSweep } from "./IAutoMovieSweep";

/**
 * A sweep whose sections are paired by polar direction about the spine.
 *
 * Every section is star-shaped about its spine point. Guides and features
 * correct the radius that the stations give, before the scale.
 */
export interface IAutoMovieSweepByDirection extends IAutoMovieSweep.IBase {
  /** Discriminator; a sweep that omits it is paired by direction. */
  correspondence?: "direction";

  /**
   * Key sections in strictly increasing finite station order, with at least one
   * entry.
   *
   * @minItems 1
   */
  stations: IAutoMovieSweep.IStation[];

  /** Optional silhouette radius profiles at distinct polar directions. */
  guides?: IAutoMovieSweep.IGuide[];

  /**
   * Optional compact radius correction bands. Bands are applied before scale
   * and add where they overlap.
   */
  features?: IAutoMovieSweep.IFeature[];
}
