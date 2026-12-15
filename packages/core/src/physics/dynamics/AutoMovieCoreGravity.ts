import type { IAutoMovieVector3 } from "@automovie/interface";

import { GRAVITY_DOWN } from "../../internal/physical-gravity/GRAVITY_DOWN";
import { STANDARD_GRAVITY } from "../../internal/physical-gravity/STANDARD_GRAVITY";

/**
 * The standard gravity every law, solver and default reads.
 *
 * It acts along the canonical frame's -Y.
 */
export namespace AutoMovieCoreGravity {
  /** Standard gravity, 9.80665 m/s² exactly (3rd CGPM, 1901; ISO 80000-3). */
  export const STANDARD: number = STANDARD_GRAVITY;

  /** Standard gravity as a world vector, in m/s². */
  export const DOWN: Readonly<IAutoMovieVector3> = GRAVITY_DOWN;
}
