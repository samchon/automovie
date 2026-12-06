import type { ISoftBodyDihedralFoldVertex } from "./ISoftBodyDihedralFoldVertex";

/**
 * One prepared bend.
 */
export interface ISoftBodyDihedralFold {
  /**
   * Its four particles, the shared edge first.
   */
  vertices: readonly ISoftBodyDihedralFoldVertex[];

  /**
   * Its rest angle, radians.
   */
  rest: number;

  /**
   * Its angle at given positions, radians.
   */
  angle: (values: ArrayLike<number>) => number;

  /**
   * Its angle's gradients at given positions; null when it is degenerate.
   */
  gradient: (
    values: ArrayLike<number>,
    out?: Float64Array<ArrayBufferLike>,
  ) => ArrayLike<number> | null;
}
