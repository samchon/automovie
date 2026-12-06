import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Sampled contact whose axis-point distance is independently bounded.
 */
export interface IWitness {
  /**
   * Rounded signed gap between the selected axis points, less both radii.
   */
  separation: number;
  /**
   * Rounded world point inside the ideal overlap, weighted by radius.
   */
  point: IAutoMovieVector3;
}
