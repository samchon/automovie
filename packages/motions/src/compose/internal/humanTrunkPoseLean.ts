import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrunkPoseHanging } from "./IHumanTrunkPoseHanging";
import { humanTrunkPoseAbout } from "./humanTrunkPoseAbout";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import { humanTrunkPoseAxis } from "./humanTrunkPoseAxis";

/* ------------------------------------------------------------------------
 * The hip hinge that brings work within the arms
 * ---------------------------------------------------------------------- */

/*
 * A posture hinged forward about its hip joints' axis by an angle: a hip
 * hinge, the whole body above the legs pitched about the hip joints' axis,
 * with the thighs, knees and shins (or the seat) kept as the support, so the
 * hinge keeps the hip joints in place and the legs on their goals.
 * Parameter body: The body.
 * Parameter posture: The posture; its legs keep their goals.
 * Parameter degrees: The forward pitch about the hip axis, degrees.
 * Parameter hanging: The arms that hang free under gravity, as they hang before
 * the hinge (`hang`); none when absent.
 * Returns: The hinged posture.
 */
export function humanTrunkPoseLean(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  degrees: number,
  hanging: readonly IHumanTrunkPoseHanging[] = [],
): IAutoMovieMotionHumanPosture {
  const hip: IHumanTrunkPoseAxis = humanTrunkPoseAxis(body, posture);
  const hinged: IAutoMovieMotionHumanPosture = humanTrunkPoseAbout(posture, hip.point, {
    pitch: degrees,
    roll: 0,
  });
  if (hanging.length === 0) return hinged;

  // A free arm hangs plumb from the shoulder the hinge carries: the arm
  // moves by the shoulder's displacement and keeps its world attitude.
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.fromAxisAngle(hip.axis, degrees);
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...hinged.limbs };
  for (const arm of hanging) {
    const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(
        hip.point,
        AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.subtract(arm.shoulder, hip.point),
        ),
      ),
      arm.shoulder,
    );
    limbs[`${arm.side}Arm`] = {
      point: AutoMovieEngineVector3.add(arm.wrist, shift),
      bend: AutoMovieEngineVector3.add(arm.elbow, shift),
      rotation: arm.rotation,
    };
  }
  return { ...hinged, limbs };
}
