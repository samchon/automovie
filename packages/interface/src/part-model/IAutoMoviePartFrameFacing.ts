import type { IAutoMoviePartFrameAim } from "./IAutoMoviePartFrameAim";

/**
 * Authored rigid frame oriented by two directions in its enclosing frame, without
 * quaternion algebra.
 *
 * The frame's `+Y` follows {@link out} and its `+X` follows {@link along} orthogonalized
 * against `+Y`, completing a right-handed basis (`+Z = +X x +Y`). Zero-length or parallel
 * directions define no frame and produce a finding.
 */
export interface IAutoMoviePartFrameFacing {
  readonly type: "facing";

  /** Origin translation `[x, y, z]` in metres in the enclosing frame. */
  readonly xyz: readonly [number, number, number];

  /** Direction of local `+Y` in the enclosing frame (any nonzero vector), or aim at a port. */
  readonly out: readonly [number, number, number] | IAutoMoviePartFrameAim;

  /**
   * Direction of local `+X` in the enclosing frame, made perpendicular to `out`, or aim at a
   * port. Absent, uses the enclosing frame's `+X`.
   */
  readonly along?: readonly [number, number, number] | IAutoMoviePartFrameAim;
}
