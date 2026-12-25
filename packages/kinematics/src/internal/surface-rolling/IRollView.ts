import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A body with what rolling has added to its movement until a second. */
export interface IRollView {
  /** The second. */
  readonly second: number;

  /** What was added to each coordinate. */
  readonly added: Float64Array;

  /** The root in the world. */
  readonly root: IAutoMovieRigidTransform;
}
