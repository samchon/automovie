import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { BEND_LOWER_HEEL } from "./BEND_LOWER_HEEL";
import { BEND_LOWER_KNEE } from "./BEND_LOWER_KNEE";
import type { BendLowerStrategy } from "./BendLowerStrategy";
import { bendLowerHipDrop } from "./bendLowerHipDrop";
import { bendLowerRetreat } from "./bendLowerRetreat";
import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../trunk-pose/prepareHumanTrunkPosePelvisLimit";
import { listed } from "./listed";
import { prepareRaised } from "./prepareRaised";
import { prepareStoop } from "./prepareStoop";
import { sunk } from "./sunk";

/**
 * Lower a standing posture while keeping the planted feet's goals.
 *
 * Sample trunk pitch and lateral tilt in degrees, depth as a share from 0 to 1,
 * and hip retreat in metres. Resolve the planted legs against the new stance.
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
