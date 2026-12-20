import type { IAutoMovieVector3 } from "@automovie/interface";

import { STANDARD_GRAVITY } from "../../internal/physical-gravity/STANDARD_GRAVITY";

/**
 * The standard gravity every law, solver and default reads.
 *
 * It acts along the canonical frame's -Y.
 */
export namespace AutoMovieGeometryGravity {
  /** Standard gravity, 9.80665 m/s² exactly (3rd CGPM, 1901; ISO 80000-3). */
  export const STANDARD: number = STANDARD_GRAVITY;

  /**
   * Standard gravity as a world vector along the canonical -Y.
   *
   * @returns A new vector in m/s² on each call.
   */
  export function down(): IAutoMovieVector3 {
    return { x: 0, y: -STANDARD_GRAVITY, z: 0 };
  }
}
