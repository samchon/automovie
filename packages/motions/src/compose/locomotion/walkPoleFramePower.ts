import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareResolveHumanTrunk } from "../../internal/trunk-pose/prepareResolveHumanTrunk";
import type { IWalkPoleFrameArm as IArm } from "../../internal/locomotion/IWalkPoleFrameArm";
import { walkPoleFrameArm as arm } from "../../internal/locomotion/walkPoleFrameArm";

/*
 * A body's power-grip angle before it holds anything: the angle between the
 * forearm, the wrist at its neutral, and the bar a grasp wraps
 * (`HumanGraspHand` lays the grip frame's forward along the bar's wrapped
 * axis), on the bar's side that makes it acute, as a grasp from a bar's
 * declared frame leaves the planted end (`neutral` reads the same angle off a
 * hold).
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The angle, degrees in [0, 90].
 */
export function walkPoleFramePower(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
    body,
    side,
    "grip",
    "flat",
  )();
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    grip.normal,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      grip.forward,
      AutoMovieEngineVector3.scale(
        normal,
        AutoMovieEngineVector3.dot(grip.forward, normal),
      ),
    ),
  );
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const { hand: wrist, lower, hung: straight }: IArm = arm(side);
  const hung: IAutoMovieResolvedBones = prepareResolveHumanTrunk(body, [
    lower,
    wrist,
  ])(posture, straight);
  const hand: IAutoMovieResolvedBone = hung[AutoMovieEngineBoneIndex[wrist]]!;
  const fore: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.worldRotation),
      AutoMovieEngineVector3.subtract(
        hand.worldPosition,
        hung[AutoMovieEngineBoneIndex[lower]]!.worldPosition,
      ),
    ),
  );
  const angle: number =
    (Math.acos(
      Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(fore, forward))),
    ) *
      180) /
    Math.PI;
  return Math.min(angle, 180 - angle);
}
