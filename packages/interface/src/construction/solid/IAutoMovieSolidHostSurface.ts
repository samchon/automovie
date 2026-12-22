import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/** One surface as the host. */
export interface IAutoMovieSolidHostSurface {
  /** Discriminator of a surface host. */
  type: "surface";

  /** The host surface. */
  surface: IAutoMovieSolidSurface;
}
