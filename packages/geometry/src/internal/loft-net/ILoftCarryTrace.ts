import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Optional observations of a transfer, all lengths in sketch units. */
export interface ILoftCarryTrace {
  /** Original mesh positions in drawing coordinates. Compare only witnesses on unchanged inputs. */
  readonly cut?: Float64Array;
  /**
   * Read the first landing once per independent vertex, before opening narrow faces.
   * Coordinates are in the cutting frame. The foot and normal precede the slide.
   * Along and round are lengths. The raised height is measured from the slid foot.
   * The last two points are the start and end of projection. Do not mutate them.
   */
  readonly land?: (
    id: number, foot: Readonly<AutoMovieVector3Tuple>, normal: AutoMovieVector3Tuple,
    along: number, round: number, height: number,
    from: AutoMovieVector3Tuple, point: AutoMovieVector3Tuple, landedNormal: AutoMovieVector3Tuple,
  ) => void;
}
