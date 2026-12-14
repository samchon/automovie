import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One leaf: a range of one segment measured by distance.
 */
export interface IPathLeaf {
  /** The segment it lies in. */
  segment: number;

  /** The distance it begins at. */
  from: number;

  /** The segment's `u` at its two ends. */
  low: number;
  high: number;

  /** The segment's `u` at a distance past its start. */
  ratio: (distance: number) => number;

  /** Its unit tangent and untwisted frame at its start. */
  tangent: IAutoMovieVector3;
  frame: IAutoMovieQuaternion;
}
