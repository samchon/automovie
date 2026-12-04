import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { BEND_LOWER_HEEL } from "../../internal/bend-lowering/BEND_LOWER_HEEL";
import { BEND_LOWER_KNEE } from "../../internal/bend-lowering/BEND_LOWER_KNEE";
import type { BendLowerStrategy } from "../../internal/bend-lowering/BendLowerStrategy";
import { bendLowerHipDrop } from "../../internal/bend-lowering/bendLowerHipDrop";
import { bendLowerRetreat } from "../../internal/bend-lowering/bendLowerRetreat";
import { bendLowerStoopReach } from "../../internal/bend-lowering/bendLowerStoopReach";
import { prepareHumanTrunkPoseIncline } from "../../internal/trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../../internal/trunk-pose/prepareHumanTrunkPosePelvisLimit";

/*
 * A standing posture lowered by a strategy: the hips dropped by a ratio of
 * the strategy's drop and moved back along its key, the trunk pitched, the
 * planted legs re-solved by their unchanged goals. Evaluates the current
 * pivots and trunk against that time's actual stance.
 * Parameter body: The body.
 * Parameter strategy: The strategy.
 * Returns: The reader of the lowered posture, at the standing posture, the trunk
 * inclination, degrees, shared by the lumbopelvic rhythm, how far down, 0 to 1,
 * how far the hips move back, metres, and the frontal inclination, degrees.
 */
export function prepareBendLowerLower(
  body: IAutoMovieMotionHumanBody,
  strategy: BendLowerStrategy,
): (
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  ratio: number,
  back: number,
  lateral?: number,
) => IAutoMovieMotionHumanPosture {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const knee: number = BEND_LOWER_KNEE[strategy];
  const lift: number = BEND_LOWER_HEEL[strategy];
  const deepestDrop: number = bendLowerHipDrop(body, knee, lift);
  // The same two links that set the hip height also set its sagittal
  // position over the planted ankle. Without the horizontal component
  // a squat asks its shank to tip farther forward than its ankle allows.
  const stoop: boolean = strategy === "stoop";
  const backAtDepth: number = stoop ? 0 : bendLowerRetreat(body, knee, lift);
  const raiseLeft: ReturnType<typeof prepareRaised> = prepareRaised(
    body,
    "left",
  );
  const raiseRight: ReturnType<typeof prepareRaised> = prepareRaised(
    body,
    "right",
  );
  const limit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const sink: ReturnType<typeof prepareStoop> | undefined = stoop
    ? prepareStoop(body)
    : undefined;
  const lowerPlanted: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  return (
    posture: IAutoMovieMotionHumanPosture,
    pitch: number,
    ratio: number,
    back: number,
    lateral: number = 0,
  ): IAutoMovieMotionHumanPosture => {
    if (ratio <= 0 && pitch === 0 && back === 0) return posture;
    const drop: number = deepestDrop * ratio;
    const goal: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: posture.root,
      yaw: posture.yaw,
    })({
      x: hips.x,
      y: hips.y - drop,
      z: hips.z - back - ratio * backAtDepth,
    });
    const level: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(hips),
    );
    // A squat deeper than the ankles' 20 degree dorsiflexion range lets the
    // heels rise, each foot turning about its toes' joint, the contact its
    // goal names (provisional heel lift).
    const heel: number = lift * ratio;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    if (heel > 0) {
      if (posture.limbs.leftLeg?.rotation !== undefined)
        limbs.leftLeg = raiseLeft(posture.limbs.leftLeg, heel);
      if (posture.limbs.rightLeg?.rotation !== undefined)
        limbs.rightLeg = raiseRight(posture.limbs.rightLeg, heel);
    }

    // The pelvis tilts by what the hips leave it over the ankles as the legs
    // will hold them: a lifted heel raises its ankle and folds the thigh
    // further, so the limit is read after the lift.
    const leftAnkle: IAutoMovieVector3 = limbs.leftLeg!.point;
    const rightAnkle: IAutoMovieVector3 = limbs.rightLeg!.point;
    const tilt: IAutoMovieMotionHumanTrunk.IInclineResult = incline(
      posture.joints,
      pitch,
      limit(level, posture.yaw, { left: leftAnkle, right: rightAnkle }),
    );
    const tipped: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + tilt.pitch,
    };
    // The lumbar and thoracic sections share the frontal inclination as
    // in a unilateral carry. Preserve each section's flexion and twist.
    const joints: IAutoMovieMotionHumanPosture["joints"] =
      lateral === 0
        ? tilt.joints
        : {
            ...tilt.joints,
            spine: listed(tilt.joints.spine, lateral, ratio),
            chest: listed(tilt.joints.chest, lateral, ratio),
          };

    // With the heels up the toes bend at their joints and stay flat on the floor.
    const placed: IAutoMovieMotionHumanPosture = {
      ...tipped,
      joints:
        heel > 0
          ? { ...joints, leftToes: [heel, 0, 0], rightToes: [heel, 0, 0] }
          : { ...joints },
      limbs,
      root: AutoMovieEngineVector3.subtract(
        goal,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tipped),
          hips,
        ),
      ),
    };
    if (sink === undefined || ratio <= 0) return lowerPlanted(placed);
    const sunk: number = sink(posture, placed, leftAnkle, rightAnkle, ratio);
    return lowerPlanted(
      sunk > -Infinity
        ? { ...placed, root: { ...placed.root, y: placed.root.y - sunk } }
        : placed,
    );
  };
}

/*
 * A section's angles with its half of the frontal inclination.
 */
function listed(
  angles: readonly [number, number, number] | undefined,
  lateral: number,
  ratio: number,
): [number, number, number] {
  const [pitch, roll, yaw] = angles ?? [0, 0, 0];
  return [pitch, roll + (lateral * ratio) / 2, yaw];
}

/*
 * A foot's goal with its heel raised about its toes' joint.
 */
function prepareRaised(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (goal: IAutoMovieHumanLimbGoal, heel: number) => IAutoMovieHumanLimbGoal {
  const joint: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
    prepareHumanFootPoint(body, side, "mtp")();
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  const offset: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "mtp");
  return (
    goal: IAutoMovieHumanLimbGoal,
    heel: number,
  ): IAutoMovieHumanLimbGoal => {
    const rotation: NonNullable<IAutoMovieHumanLimbGoal["rotation"]> =
      goal.rotation!;
    const lifted: IAutoMovieMotionHumanFoot.IPlacement = pivot(
      joint({ ankle: goal.point, rotation }),
      humanFootHeading(rotation),
      -heel,
    );
    return {
      ...goal,
      point: lifted.ankle,
      rotation: lifted.rotation,
      contact: offset(),
    };
  };
}

/*
 * How far a stoop sinks its root, metres, -Infinity when no leg asks it: at the
 * least of the two legs, the hip comes down to the distance from its ankle that
 * the standing distance gives at that ratio of the deepest stoop.
 */
function prepareStoop(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  placed: IAutoMovieMotionHumanPosture,
  leftAnkle: IAutoMovieVector3,
  rightAnkle: IAutoMovieVector3,
  ratio: number,
) => number {
  const deepest: number = bendLowerStoopReach(body);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    placed: IAutoMovieMotionHumanPosture,
    leftAnkle: IAutoMovieVector3,
    rightAnkle: IAutoMovieVector3,
    ratio: number,
  ): number => {
    const standing: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    const lowered: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      placed.root,
      humanPostureHeading(placed),
      placed.joints.hips,
    );
    return Math.min(
      sunk(standing.left, lowered.left, leftAnkle, deepest, ratio),
      sunk(standing.right, lowered.right, rightAnkle, deepest, ratio),
    );
  };
}

/*
 * How far one leg of a stoop lets the root sink, metres.
 */
function sunk(
  standing: IAutoMovieVector3,
  lowered: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  deepest: number,
  ratio: number,
): number {
  const start: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    standing,
    ankle,
  );
  const current: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    lowered,
    ankle,
  );
  const initial: number = AutoMovieEngineVector3.dot(start, start);
  const height: number =
    initial +
    (deepest - initial) * ratio -
    current.x * current.x -
    current.z * current.z;
  return height < 0 ? -Infinity : current.y - Math.sqrt(height);
}
