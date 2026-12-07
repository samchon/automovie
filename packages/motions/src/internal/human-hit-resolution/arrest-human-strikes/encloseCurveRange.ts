import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import { preparePowerHumanSegment } from "../../action-preparation/preparePowerHumanSegment";
import { bernstein } from "../../prepared-tracks/bernstein";

/**
 * Conservative axis-aligned box enclosing a width-3 prepared polynomial curve
 * over `[from, to]` via the Bernstein convex-hull property (Farin 2002,
 * sections 4.2 and 5.8; Drake `d24846d`,
 * `multibody/optimization/kinematic_trajectory_optimization.cc:AddPositionBounds`,
 * BSD-3-Clause).
 */
export function encloseCurveRange(
  curve: IAutoMovieMotionHumanPreparedCurve,
  from: number,
  to: number,
): IAutoMovieResolveContactEvents.IBounds | undefined {
  const times: readonly number[] = curve.times;
  if (times.length < 2) return undefined;
  const firstTime: number = times[0]!;
  const lastTime: number = times[times.length - 1]!;
  const start: number = Math.max(firstTime, Math.min(lastTime, from));
  const end: number = Math.max(firstTime, Math.min(lastTime, to));
  const degree: number = curve.degree;

  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  let covered: boolean = false;

  for (let s: number = 0; s < times.length - 1; ++s) {
    const segStart: number = times[s]!;
    const segEnd: number = times[s + 1]!;
    if (segEnd < start || segStart > end) continue;
    if (segEnd === start && s + 1 < times.length - 1 && start < end) continue;
    const lo: number = Math.max(start, segStart);
    const hi: number = Math.min(end, segEnd);
    covered = true;
    const powersX: readonly number[] = preparePowerHumanSegment(curve, s, 0)(
      lo,
      hi,
    );
    const powersY: readonly number[] = preparePowerHumanSegment(curve, s, 1)(
      lo,
      hi,
    );
    const powersZ: readonly number[] = preparePowerHumanSegment(curve, s, 2)(
      lo,
      hi,
    );
    for (let i: number = 0; i <= degree; ++i) {
      const bx: number = bernstein(powersX, degree, i);
      const by: number = bernstein(powersY, degree, i);
      const bz: number = bernstein(powersZ, degree, i);
      if (bx < minX) minX = bx;
      if (bx > maxX) maxX = bx;
      if (by < minY) minY = by;
      if (by > maxY) maxY = by;
      if (bz < minZ) minZ = bz;
      if (bz > maxZ) maxZ = bz;
    }
  }
  if (!covered) return undefined;
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}
