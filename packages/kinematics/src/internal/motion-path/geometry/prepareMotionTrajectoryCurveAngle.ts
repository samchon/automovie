import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import { blossShareIntegral } from "./blossShareIntegral";

const smoothstep = AutoMovieGeometryUnitStepOperations.smoothstep;

/**
 * The travel angle at a ground distance into a clothoid or Bloss row,
 * radians, from its start angle `h`: `h + κ0 u + c u² / 2` on a clothoid,
 * and on Bloss `h + κ0 u + Δκ (L (B(t1) − B(t0)) − b(t0) u)` with
 * `b = 3t² − 2t³`, `B = t³ − t⁴ / 2` its integral, `t0` the row's offset
 * share and `t1` the share at `u`.
 */
export function prepareMotionTrajectoryCurveAngle(
  { start, rate, bloss }: IMotionTrajectoryPathCurve,
  h: number,
): (ground: number) => number {
  // The clothoid keeps its original sum order, so a trajectory without Bloss
  // easements places its rows to the same bits as before they existed.
  if (bloss === undefined)
    return (ground: number): number =>
      h + start * ground + (rate * ground * ground) / 2;
  const { offset, full, change }: IMotionTrajectoryPathBloss = bloss;
  const from: number = offset / full;
  const before: number = blossShareIntegral(from);
  const curvature: number = smoothstep(from);
  return (ground: number): number =>
    h +
    (start * ground +
      change *
        (full * (blossShareIntegral((offset + ground) / full) - before) -
          curvature * ground));
}
