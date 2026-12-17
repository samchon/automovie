import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * One and the same shift from each copy to the next: the steps of a stair, the
 * rows of a stand. Each copy's frame is moved and not turned, and the first one is
 * the repeat's own.
 *
 * Follows `replicate` of MuJoCo's XML reference with its `offset` alone.
 */
export interface IAutoMovieModelCourseOffset {
  /** Discriminator. */
  type: "offset";

  /** From one copy to the next, metres along the axes of the repeat's frame. */
  offset: Readonly<Partial<IAutoMovieVector3>>;
}
