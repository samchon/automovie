import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Which points of a loose part tell where a site on it is, while no cut changes them. */
export interface ILooseSite {
  /** Numbers of the points that are read: those that carry the site and their neighbours. */
  readonly points: Int32Array;

  /** Their places at rest, x, y, z of each. */
  readonly rest: Float64Array;

  /** Share of each in the place of the site. Together 1. */
  readonly weights: Float64Array;

  /**
   * For a cord, the share of each in the direction of the cord there, together 0. `null` for
   * a sheet and a volume, whose matter has an attitude of its own.
   */
  readonly tangent: Float64Array | null;

  /** Attitude of the site at rest, in the axes in which the part is stated. */
  readonly rotation: IAutoMovieQuaternion;
}
