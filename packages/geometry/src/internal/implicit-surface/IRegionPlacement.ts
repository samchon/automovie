import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** Where the carriers of a pose hold the regions of a contact. The arrays are rewritten region by region. */
export interface IRegionPlacement {
  /** The turn of each region from rest, a matrix of nine numbers row by row. */
  readonly turns: Float64Array;

  /** The shift of each region after its turn, metres. */
  readonly shifts: Float64Array;

  /** The lowest and the highest corner of the box that holds the field of each region, metres. */
  readonly bounds: Float64Array;

  /** Write one region at a pose. */
  readonly place: (region: number, posed: readonly IAutoMovieResolvedBone[]) => void;
}
