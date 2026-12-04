import { HUMAN_ARM_TRAJECTORY_RANGE } from "./HUMAN_ARM_TRAJECTORY_RANGE";
import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";

/*
 * How far one arm's coordinates at a frame pass their hard ranges: each bounded
 * free coordinate's excess over its box and the shoulder chart's swing past its
 * disc, the largest, weighted by `HUMAN_ARM_TRAJECTORY_RANGE` into the
 * solver's tolerance units; negative or zero inside them. The same ranges the
 * convex model's elastic rows hold at every frame (`HumanArmTrajectoryRanges`)
 * and the projection holds at the knots (`HumanArmTrajectoryModel.ranged`),
 * read here on the trajectory between knots, where the interpolant can pass a bound
 * the knots keep.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter swing: The chart's disc radius (`HumanArmTrajectoryModel.swing`).
 * Returns: The reader of the largest excess, in tolerance units, at its
 * coordinates at a frame.
 */
export function prepareHumanArmTrajectoryRangeExcess(
  c: Pick<HumanArmTrajectoryModel.IContext, "free" | "bounds">,
  a: number,
  swing: number,
): (v: readonly number[]) => number {
  const bounded: IBounded[] = c.free[a]!.flatMap((d: number): IBounded[] => {
    const b: [number, number] | null | undefined = c.bounds[a]![d];
    return b === null || b === undefined ? [] : [{ d, low: b[0], high: b[1] }];
  });
  return (v: readonly number[]): number => {
    let excess: number = Math.hypot(v[0]!, v[1]!) - swing;
    for (const { d, low, high } of bounded)
      excess = Math.max(excess, low - v[d]!, v[d]! - high);
    return HUMAN_ARM_TRAJECTORY_RANGE * excess;
  };
}

/*
 * A bounded free coordinate and its box.
 */
interface IBounded {
  d: number;
  low: number;
  high: number;
}
