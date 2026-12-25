import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** What the engine has chosen for a contact that rests or whose sites fit at several turns. */
export interface IRest {
  /**
   * One number for each of `DIRECTION_NAMES`, of which only those of directions that rest count, or `null`
   * where none does.
   */
  readonly values: Float64Array | null;

  /**
   * The places of both frames after the turns that were taken, each in its link or its loose part.
   * `null` where a frame stays as it was read.
   */
  readonly turned: readonly [a: IAutoMovieRigidTransform | null, b: IAutoMovieRigidTransform | null];
}
