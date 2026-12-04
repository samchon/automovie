import { humanArmSwingRadius } from "../kinematics/humanArmSwingRadius";

import type { RangeContext as HumanArmTrajectoryModelRangeContext } from "./RangeContext";
import type { IContext as IHumanArmTrajectoryModelContext } from "./IContext";

/*
 * The objective and the constraints of an arms' trajectory
 * (`HumanArmTrajectory`), evaluated at an iterate; its context is built by
 * `HumanArmTrajectoryContext` and its convex model by
 * `prepareHumanArmTrajectoryConvexification`, both on the `HUMAN_ARM_TRAJECTORY_*` terms.
 *
 * Objective: each arm's squared coordinate accelerations; its elbow's and
 * wrist's squared Cartesian steps, CHOMP's arc length (Zucker et al. 2013, IJRR
 * 32:1164), so the workspace travel is short; and on the hold the hand's
 * squared distance and rotation off its site, the rotation giving way where the
 * arm's range cannot meet it (`HumanPosture.IGoal.contact`).
 *
 * Constraints, met by TrajOpt's exact l1 penalty: on the hold the hand's
 * contact on its site's disc and each declared effector point within its
 * physical displacement bound; every collider probe of the arm (the tangle
 * audit's corners) no deeper in any shape than its allowance at every waypoint,
 * and swept between two waypoints no deeper (its parts' cast hulls, TrajOpt's
 * continuous check on the same colliders); two arms' probes
 * as clear of each other; the elbow's, wrist's and fingertips' speed within the
 * audit's travel bound; and, hard, the joints' ranges. The hand's contact is a
 * unilateral contact on its site: its place along the surface is within the
 * disc and drawn to the site, its height along the touched collider's outward
 * normal is no lower than the site's, and the lift is minimised, so the hand
 * stands off by the least that keeps its own colliders out of the touched
 * segment.
 */

/**
 * An arm's coordinates projected onto its hard ranges, the nearest point of
 * that convex set (a projected step, Bertsekas 1976, "On the
 * Goldstein-Levitin-Polyak gradient projection method", IEEE TAC 21:174): the
 * chart's swing brought back to the disc `invalid` reads, along its radius,
 * and each boxed coordinate clamped to its bounds. Coordinates in range are
 * returned as they are, so the one reading `invalid` refuses by holds on
 * every iterate.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Returns: The reader of the coordinates in range.
 */
export function prepareRanged(
  c: HumanArmTrajectoryModelRangeContext,
  a: number,
): (v: readonly number[]) => number[] {
  const disc: number = humanArmSwingRadius(c, a);
  const free: readonly number[] = c.free[a]!;
  const bounds: IHumanArmTrajectoryModelContext["bounds"][number] = c.bounds[a]!;
  return (v: readonly number[]): number[] => {
    const out: number[] = [...v];
    const xy: number = Math.hypot(out[0]!, out[1]!);
    if (xy > disc) {
      out[0] = (out[0]! * disc) / xy;
      out[1] = (out[1]! * disc) / xy;
    }
    free.forEach((d: number): void => {
      const b: [number, number] | null | undefined = bounds[d];
      if (b !== null && b !== undefined)
        out[d] = Math.min(b[1], Math.max(b[0], out[d]!));
    });
    return out;
  };
}
