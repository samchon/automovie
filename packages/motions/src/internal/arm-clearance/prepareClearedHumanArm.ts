import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareSolveHumanArmClearing } from "../../internal/arm-clearance/prepareSolveHumanArmClearing";
import { prepareHumanJointRom } from "../body-kinematics/prepareHumanJointRom";
import type { IArmBones } from "./IArmBones";
import { NONE } from "./NONE";
import { armBones } from "./armBones";
import { prepareHumanArmClearanceRoom } from "./prepareHumanArmClearanceRoom";

/**
 * An arm turned at the shoulder and the elbow until its room (`room`) is
 * within an allowance: the least turn, along the first direction of a fixed
 * order that clears it (`HumanArmClearing`), not the nearest clear arm in
 * every direction.
 *
 * A hanging arm lies along the flank, so a forearm that swings forward from
 * it while the upper arm turns inward crosses the front of the waist, and a
 * person lets the elbow out as the hand comes up; a hand raised toward
 * someone who stands close would pass through them, and a person folds the
 * elbow and brings the hand up near their own chest. Both are one rule over
 * the two freedoms that move a forearm without a goal, the upper arm's
 * abduction and the elbow's flexion: `HumanArmClearing` takes the least turn,
 * along the first of its fixed order of directions that clears the arm,
 * inside both joints' ranges. The room is not smooth (a forearm leaves one
 * shape as it meets another), so no slope is followed. When no direction
 * clears the arm, the turn with the least room is taken.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter others: Another body's placed colliders in the arm's way; none when
 * absent.
 * Parameter forearmDepth: Maximum depth of a moving forearm's solid,
 * metres, when the caller interpolates the cleared keys.
 * Returns: The stage of the room the arm may lack, degrees, which gives the
 * reader of the arm's joint angles, the hand's unchanged, at the pose the arm
 * is read in, the arm's joint angles and what each of the room's readings may
 * keep; none when absent.
 */
export function prepareClearedHumanArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  forearmDepth?: number,
): (
  allowed: number,
) => (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  baseline?: IAutoMovieMotionHumanArmClearance.IBaseline,
) => IAutoMovieMotionHumanArmClearance.IArm {
  const { upper, lower }: IArmBones = armBones(side);
  const room: ReturnType<typeof prepareHumanArmClearanceRoom> = prepareHumanArmClearanceRoom(
    body,
    side,
    others,
    forearmDepth,
  );
  const outside: ReturnType<typeof prepareHumanJointRom> =
    prepareHumanJointRom(body);
  const upperOutside: ReturnType<ReturnType<typeof prepareHumanJointRom>> =
    outside(upper);
  const lowerOutside: ReturnType<ReturnType<typeof prepareHumanJointRom>> =
    outside(lower);
  function range(of: IAutoMovieMotionHumanArmClearance.IArm): number {
    return upperOutside(of.upper) + lowerOutside(of.lower);
  }
  return (allowed: number) =>
    (
      pose: IAutoMoviePose,
      arm: IAutoMovieMotionHumanArmClearance.IArm,
      baseline: IAutoMovieMotionHumanArmClearance.IBaseline = NONE,
    ): IAutoMovieMotionHumanArmClearance.IArm =>
      prepareSolveHumanArmClearing({
        over: (of: IAutoMovieMotionHumanArmClearance.IArm): number =>
          room(pose, of, baseline) - allowed,
        range,
      })(arm);
}
