import type { IAutoMovieVector3 } from "@automovie/interface";

/** Sites of one link in their common plane. */
export interface IClipLayout {
  /** The place of each site in the axes of the plane, `+Y` away from the support. */
  readonly places: readonly IAutoMovieVector3[];

  /** Greatest distance of a site from the plane, metres. */
  readonly bent: number;
}
