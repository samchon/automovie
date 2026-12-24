import type { IAutoMovieEnvironmentSpan } from "./IAutoMovieEnvironmentSpan";

/**
 * Floor beside a piece that nothing else enters, inside the room. Free spaces may
 * overlap each other.
 */
export interface IAutoMovieEnvironmentFreeSpace {
  /** What it is for, such as `work aisle`, which a finding carries. */
  name: string;

  /** The side of the piece's box it starts from. */
  side: "front" | "back" | "left" | "right";

  /**
   * Size away from the piece, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /**
   * Size along that side, metres; the side's own when absent.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Least size along that side, metres, in place of `width`: the side's own when
   * that is greater.
   *
   * @exclusiveMinimum 0
   */
  minimumWidth?: number;

  /** Where it lies along that side; in the middle when absent. */
  along?: IAutoMovieEnvironmentSpan;
}
