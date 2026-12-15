import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** Height and orientation of the same world support at a plan position. */
export interface IAutoMovieWorldGroundSample {
  /** Surface height in world metres along `+Y`. */
  height: number;

  /** Upward unit normal in world coordinates, or null if unavailable. */
  normal: IAutoMovieVector3 | null;
}
