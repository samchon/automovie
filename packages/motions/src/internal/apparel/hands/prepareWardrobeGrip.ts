import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { frameBones as humanHandFrameBones } from "../../hand-placement/human-hand/frameBones";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

/**
 * Prepare the grip frame sampled in the display's actual hand rotation.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The grip frame at a posture.
 */
export function prepareWardrobeGrip(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const selected: readonly AutoMovieHumanoidBone[] = [
    ...humanHandFrameBones(body, side, "grip"),
  ];
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, selected);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    selected,
  );
  const frame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, "grip");
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform => {
    const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(posture);
    const posed: IAutoMovieResolvedBones = bones(resolution.pose);
    return {
      position: frame(posed).point,
      rotation: posed[hand]!.worldRotation,
    };
  };
}
