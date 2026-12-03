import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import type { HumanTrunkPoseLimits } from "./HumanTrunkPoseLimits";

/*
 * The room a joint's range leaves an axis from its present angle toward one
 * side, degrees, not negative: unbounded where the rig gives the axis no
 * range, none where the axis is locked.
 * Parameter body: The body, for the joint's range.
 * Parameter bone: The joint.
 * Parameter axis: The clinical axis: 0 flexion, 1 abduction, 2 twist.
 * Returns: The reader of the room, degrees, from the joint's present angle on
 * the axis, degrees, and the side, +1 toward the range's maximum or -1 toward
 * its minimum.
 */
export function prepareHumanTrunkPoseRoom(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  axis: 0 | 1 | 2,
): (present: number, sign: number) => number {
  const limits: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
  const range: HumanTrunkPoseLimits | undefined =
    axis === 0
      ? limits?.flexion
      : axis === 1
        ? limits?.abduction
        : limits?.twist;
  if (range === null || range === undefined) return (): number => Infinity;
  const { min, max }: NonNullable<HumanTrunkPoseLimits> = range;
  return (present: number, sign: number): number =>
    Math.max(0, sign > 0 ? max - present : present - min);
}
