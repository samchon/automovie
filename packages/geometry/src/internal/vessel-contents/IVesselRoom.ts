import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";

/** A prepared room that also reads many shares after one sweep. */
export interface IVesselRoom extends AutoMovieGeometryVesselContents.IPrepared {
  /**
   * Prepare the surfaces of all shares for one way of standing.
   *
   * Each has the bits of `surface`. The reader holds its own sweep, so readers may take turns.
   */
  readonly surfaces: (
    filling: Omit<AutoMovieGeometryVesselContents.IFilling, "share">,
  ) => (share: number) => AutoMovieGeometryVesselContents.ISurface;
}
