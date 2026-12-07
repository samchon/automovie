import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../../pool-transitions/prepareLiveHumanLegGoal";
import type { Context as AquaticPostureContext } from "../aquatic-posture/Context";
import type { IHull as IAquaticCrewHull } from "./IHull";

/**
 * Convert staged hull-local motion to the displayed pose and fit the active
 * wrists and ankles; a foot keeps its entered orientation in the hull.
 */
export function prepareApply(
  context: AquaticPostureContext,
  hull: IAquaticCrewHull,
): (
  t: number,
  shape: IAutoMovieMotionHumanPosture,
  local: IAutoMovieVector3,
  left?: IAutoMovieVector3,
  right?: IAutoMovieVector3,
  braced?: boolean,
) => IAutoMovieMotionHumanPosture {
  const { body, entry } = context;
  const leftLeg: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    "left",
  );
  const rightLeg: ReturnType<typeof prepareHumanLegGoal> =
    prepareHumanLegGoal(body, "right");
  return (
    t: number,
    shape: IAutoMovieMotionHumanPosture,
    local: IAutoMovieVector3,
    left?: IAutoMovieVector3,
    right?: IAutoMovieVector3,
    braced: boolean = false,
  ): IAutoMovieMotionHumanPosture => {
    const frame: IAutoMovieRigidTransform = hull.frame(t);
    function world(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, point),
      );
    }
    const root: IAutoMovieVector3 = world(local);
    const carrierTurn: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(frame.rotation, hull.inverse);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      carrierTurn,
      humanPostureHeading(shape),
    );
    const posture: IAutoMovieMotionHumanPosture = {
      ...shape,
      ...humanPostureHeadingAngles(rotation),
      root,
      limbs: { ...shape.limbs },
    };
    function leg(
      goal: ReturnType<typeof prepareHumanLegGoal>,
      enteredRotation: IAutoMovieQuaternion,
      foot: IAutoMovieVector3,
    ): IAutoMovieHumanLimbGoal {
      return {
        ...goal(
          posture,
          {
            ankle: world(foot),
            rotation: AutoMovieEngineQuaternion.multiply(
              carrierTurn,
              enteredRotation,
            ),
          },
          false,
        ),
        planted: braced,
      };
    }
    function arm(
      side: AutoMovieHumanSide,
      grip: IAutoMovieVector3,
    ): IAutoMovieHumanLimbGoal {
      return {
        point: grip,
        bend: AutoMovieEngineVector3.add(
          grip,
          AutoMovieEngineQuaternion.rotateVector(rotation, {
            x: side === "left" ? 0.24 : -0.24,
            y: -0.18,
            z: -0.1,
          }),
        ),
      };
    }
    if (left !== undefined)
      posture.limbs.leftLeg = leg(leftLeg, entry.feet.left.rotation, left);
    const leftGrip: IAutoMovieVector3 | undefined = hull.grip.left(t);
    if (leftGrip !== undefined) posture.limbs.leftArm = arm("left", leftGrip);
    if (right !== undefined)
      posture.limbs.rightLeg = leg(
        rightLeg,
        entry.feet.right.rotation,
        right,
      );
    const rightGrip: IAutoMovieVector3 | undefined = hull.grip.right(t);
    if (rightGrip !== undefined)
      posture.limbs.rightArm = arm("right", rightGrip);
    return posture;
  };
}
