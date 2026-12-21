/**
 * Certified 7-phase piecewise-constant-jerk trajectory profile.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/profile.hpp:29-48 (MIT).
 */
export interface IGeneralJerkProfile {
  readonly duration: number;
  readonly t: readonly [number, number, number, number, number, number, number];
  readonly tSum: readonly [number, number, number, number, number, number, number];
  readonly j: readonly [number, number, number, number, number, number, number];
  readonly a: readonly [number, number, number, number, number, number, number, number];
  readonly v: readonly [number, number, number, number, number, number, number, number];
  readonly p: readonly [number, number, number, number, number, number, number, number];
  readonly pf: number;
  readonly vf: number;
  readonly af: number;
  readonly direction: "up" | "down";
}
