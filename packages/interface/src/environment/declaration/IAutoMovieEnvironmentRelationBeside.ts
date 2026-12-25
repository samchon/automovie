import type { IAutoMovieEnvironmentSpan } from "./IAutoMovieEnvironmentSpan";

/**
 * On the floor at one side of another piece, such as a chair at a table or a
 * table in front of a sofa.
 */
export interface IAutoMovieEnvironmentRelationBeside {
  /** Discriminator. */
  type: "beside";

  /** Id of the other piece. */
  piece: string;

  /** The other piece's side. */
  side: "front" | "back" | "left" | "right";

  /**
   * Distance between the two boxes, metres; 0 when absent. A negative one puts
   * the piece under the other, such as a chair's seat under a desk, and the two
   * meet only where their solids do.
   */
  gap?: number;

  /**
   * Least gap in metres. A smaller `gap` is an error, and the piece then stands at this
   * one. An absent `gap` counts as 0. Omit when intentional overlap is allowed.
   */
  minimumGap?: number;

  /**
   * Id of another piece of the same set that lies between the two, such as a
   * coffee table between a sofa and an armchair. The piece then stands past that
   * piece's box, from its front to its back at rest, with `gap` on each side of
   * it. Where that piece itself stands does not move this one. Absent, nothing
   * lies between.
   */
  across?: string;

  /**
   * Where it lies along that side, from left to right for a person who stands
   * there and faces the other piece; in the middle when absent.
   */
  along?: IAutoMovieEnvironmentSpan;

  /**
   * Its front: the `same` or `opposite` way as the other piece's, `toward` the
   * other piece or `away` from it. The same when absent.
   */
  faces?: "same" | "opposite" | "toward" | "away";
}
