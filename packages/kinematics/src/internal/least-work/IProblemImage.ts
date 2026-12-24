import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IBodyImage } from "./IBodyImage";

/** A problem as a symmetry shows it, in the axes of its own frame. */
export interface IProblemImage {
  /** -1 for a mirror, which turns every turn over, and 1 for all others. */
  readonly hand: 1 | -1;

  /**
   * The half turn whose opposite is the mirror of the axes of every frame. No turn when
   * nothing is turned over.
   */
  readonly side: IAutoMovieQuaternion;

  /** The image of each body of the problem, by its number. */
  readonly bodies: ReadonlyMap<number, IBodyImage>;
}
