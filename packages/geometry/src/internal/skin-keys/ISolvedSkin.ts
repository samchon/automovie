import type { IAutoMovieSkinSurface } from "@automovie/interface";

/**
 * The surface of a skin as it was solved, without the rounding of a stored one.
 *
 * It blends with stored surfaces by the same rule.
 */
export interface ISolvedSkin extends Omit<
  IAutoMovieSkinSurface,
  "corrected" | "unit" | "shading"
> {
  /** Displacement of each vertex in the reach of the correctives, xyz in metres. */
  readonly corrected: Float32Array;

  /** 1, or 0 where the correctives displace nothing. */
  readonly unit: 0 | 1;

  /** What the displacement adds to the unit normals, xyz in 16,383ths. It is zero until the surface is lit. */
  readonly shading: Float32Array;

  /**
   * The displacements of the vertices that the correctives move, xyz in metres, which the
   * light reads. It is null where nothing is displaced and once the surface is lit.
   */
  readonly offsets: Float64Array | null;

  /** How many regions of the contact came near another one, so that their skins were compared. */
  readonly regions: number;
}
