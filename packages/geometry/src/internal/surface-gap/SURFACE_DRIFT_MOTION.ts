import type { SurfaceDriftRow } from "./SurfaceDriftRow";

/**
 * The motion of B against A along the two directions `u` and `v` of the plane of touch, with
 * the normal `u × v`.
 */
export const SURFACE_DRIFT_MOTION: {
  /** Speed of the material of B at the place. */
  readonly speed: readonly [SurfaceDriftRow, SurfaceDriftRow];
  /** Rate at which a normal fixed to B turns, `ω × n`. */
  readonly lean: readonly [SurfaceDriftRow, SurfaceDriftRow];
  /** No rate. */
  readonly still: readonly [SurfaceDriftRow, SurfaceDriftRow];
  /** Turn about the normal. */
  readonly spin: SurfaceDriftRow;
} = {
  speed: [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0]],
  lean: [[0, 0, 0, 1, 0], [0, 0, -1, 0, 0]],
  still: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]],
  spin: [0, 0, 0, 0, 1],
};
