
import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";
import type { IHumanArmMotionBoundReach } from "./IHumanArmMotionBoundReach";
import { measureHumanArmSegmentMotions } from "./measureHumanArmSegmentMotions";
import type { IHumanArmSegmentMotion } from "./IHumanArmSegmentMotion";
import { HUMAN_ARM_MOTION_BOUND_ROUNDING } from "./HUMAN_ARM_MOTION_BOUND_ROUNDING";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

/**
 * Whether every segment of one arm moves its points less than its pairs'
 * margin between two chains in one frame, less the rounding of a read
 * distance.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Returns: The reader, at the chain read, the other chain and the reading's
 * margins (`margins`), of the arm's largest bound, metres, where every segment
 * keeps within its margin; undefined otherwise.
 */
export function prepareHumanArmMotionWithinBounds(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
): (
  from: IHumanArmMotionBoundChain,
  to: IHumanArmMotionBoundChain,
  margins: readonly number[],
) => number | undefined {
  const { upper, lower, hand }: IHumanArmMotionBoundReach = c.frames[a]![k]!.reach;
  const reaches: readonly [number, number, number] = [upper, lower, hand];
  return (
    from: IHumanArmMotionBoundChain,
    to: IHumanArmMotionBoundChain,
    margins: readonly number[],
  ): number | undefined => {
    const moved: number[] = measureHumanArmSegmentMotions(from, to).map(
      ({ travel, chord }: IHumanArmSegmentMotion, s: number): number =>
        travel + reaches[s]! * chord,
    );
    return moved.every(
      (distance: number, s: number): boolean =>
        1000 * distance < margins[3 * a + s]! - HUMAN_ARM_MOTION_BOUND_ROUNDING,
    )
      ? Math.max(0, ...moved)
      : undefined;
  };
}
