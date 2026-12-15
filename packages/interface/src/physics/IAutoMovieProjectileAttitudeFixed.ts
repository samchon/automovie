import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";

/** The `kind: "fixed"` variant of `Attitude`. */
export interface IAutoMovieProjectileAttitudeFixed {
  /** The launch rotation kept. */
  kind: "fixed";

  /** The body's rotation at launch, body to world; identity when absent. */
  rotation?: IAutoMovieQuaternion;
}
