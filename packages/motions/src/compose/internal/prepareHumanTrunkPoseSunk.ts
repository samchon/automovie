import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareHumanTrunkPoseIncline } from "./prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "./prepareHumanTrunkPosePelvisLimit";

/*
 * A posture sunk into its knees: the hips lowered and moved back along the
 * heading, and the trunk inclined forward over them by the lumbopelvic rhythm
 * (`incline`), the pelvis taking no more than the planted legs' hip flexion
 * leaves it (`pelvisLimit`) and the spine the rest. The legs keep their
 * goals. The hips start where the posture's own heading (its yaw, pitch and
 * roll) puts them, so a posture already pitched (a lean an earlier action
 * left) at no depth, back or inclination is returned in place.
 * Parameter body: The body.
 * Returns: The reader of the sunk posture from a posture, its pelvis level or
 * already pitched, how far the hips sink, metres, the trunk's forward
 * inclination, degrees, and how far the hips move back along the heading,
 * metres.
 */
export function prepareHumanTrunkPoseSunk(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  depth: number,
  inclination: number,
  back: number,
) => IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const limit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    depth: number,
    inclination: number,
    back: number,
  ): IAutoMovieMotionHumanPosture => {
    // The hips where the posture's own heading puts them, then lowered and
    // moved back along the yaw.
    const goal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(posture),
          hips,
        ),
      ),
      prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })({ x: 0, y: -depth, z: -back }),
    );
    const levelled: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(hips),
    );
    const left: IAutoMovieHumanLimbGoal | undefined = posture.limbs.leftLeg;
    const right: IAutoMovieHumanLimbGoal | undefined = posture.limbs.rightLeg;
    const tilted: IAutoMovieMotionHumanTrunk.IInclineResult = incline(
      posture.joints,
      inclination,
      left === undefined || right === undefined
        ? Infinity
        : limit(levelled, posture.yaw, {
            left: left.point,
            right: right.point,
          }),
    );
    const tipped: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + tilted.pitch,
      joints: tilted.joints,
    };
    return {
      ...tipped,
      root: AutoMovieEngineVector3.subtract(
        goal,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tipped),
          hips,
        ),
      ),
    };
  };
}
