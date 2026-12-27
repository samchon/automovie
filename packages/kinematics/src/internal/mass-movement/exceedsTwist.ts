import { AutoMovieGeometryOutwardIntervalOperations as Interval } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassLoad } from "./IMassLoad";

/**
 * Confirm strict separation after rounding a candidate turning limit.
 *
 * For a single point the remaining moment is taken about that point.
 * For a level patch with no pull, dotting the moment with the resultant
 * cancels its lever arm. The result is the normal force times the twist
 * about the centre of pressure. Jung's radius bounds the effective arm
 * by the diameter divided by sqrt(3). The box diagonal encloses that
 * diameter without another pass over every pair of corners.
 */
export function exceedsTwist(
  { force, moment }: IMassLoad,
  centre: Vector,
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  normal: Vector,
  corners: readonly Vector[],
  friction: number,
  single: boolean,
): boolean {
  const { pointOutwardInterval: point, multiplyOutwardIntervals: times, addOutwardIntervals: add } = Interval;
  const axes = ["x", "y", "z"] as const;
  const corner = corners[0]!;
  const dot = (a: Vector, b: Vector): Interval.IOutwardInterval =>
    axes.reduce((sum, axis) => add(sum, times(point(a[axis]), point(b[axis]))), point(0));
  try {
    if (single) {
      if (corners.some((other) => axes.some((axis) => other[axis] !== corner[axis]))) return false;
      const arm = (axis: keyof Vector) => add(point(corner[axis]), point(-centre[axis]));
      let residual = dot(normal, moment);
      for (let i = 0; i < 3; ++i) {
        const a = axes[(i + 1) % 3]!;
        const b = axes[(i + 2) % 3]!;
        const opposite = add(times(arm(b), point(force[a])), times(arm(a), point(-force[b])));
        residual = add(residual, times(point(normal[axes[i]!]!), opposite));
      }
      return residual[0] > 0 || residual[1] < 0;
    }

    if (friction === Infinity) return false;
    const vertical = axes.find((axis) => Math.abs(normal[axis]) === 1);
    if (!vertical || axes.some((axis) => axis !== vertical && normal[axis] !== 0)) return false;
    const shear = axes.some((axis) => axis !== vertical && force[axis] !== 0);
    const pressure = dot(normal, force);
    let capacity = pressure;
    for (const { pull } of contacts)
      if (pull) capacity = add(capacity, point(pull));
    if (shear && (capacity !== pressure || pressure[0] <= 0 ||
      corners.some((one) => one[vertical] !== corner[vertical]))) return false;
    const turn = dot(moment, shear ? force : normal);
    const lower = point(Math.max(0, turn[0], -turn[1]));
    let squared = point(0);
    for (const axis of axes) {
      let low = corner[axis];
      let high = low;
      for (const one of corners) {
        low = Math.min(low, one[axis]);
        high = Math.max(high, one[axis]);
      }
      const width = add(point(high), point(-low));
      squared = add(squared, times(width, width));
    }
    const load = times(point(friction), shear ? times(pressure, pressure) : capacity);
    return times(point(3), times(lower, lower))[0] > times(squared, times(load, load))[1];
  } catch {
    // Keep the full support answer when an enclosure overflows.
    return false;
  }
}
