import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Height and orientation of the same world support at a plan position.
 *
 * @todo Waits for the engine to answer the support under any point from one
 *   query of compiled surfaces. Then the answer of that query, with its height,
 *   normal, surface and walkability, replaces this type.
 */
export interface IAutoMovieWorldGroundSample {
  /** Surface height in world metres along `+Y`. */
  height: number;

  /** Upward unit normal in world coordinates, or null if unavailable. */
  normal: IAutoMovieVector3 | null;
}
