import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The `kind: "spin"` variant of `Attitude`. */
export interface IAutoMovieProjectileAttitudeSpin {
  /** A constant spin. */
  kind: "spin";

  /** The spin axis in the body's own frame; non-zero. */
  axis: IAutoMovieVector3;

  /** Degrees per second about `axis`, right-handed. */
  rate: number;

  /** The body's rotation at launch, body to world; identity when absent. */
  rotation?: IAutoMovieQuaternion;
}
