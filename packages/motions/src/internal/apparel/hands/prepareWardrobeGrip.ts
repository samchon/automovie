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

import { HumanHand } from "../../../posture/internal/HumanHand";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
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
    ...HumanHand.frameBones(body, side, "grip"),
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
  const frame: ReturnType<typeof HumanHand.prepareFrame> =
    HumanHand.prepareFrame(body, side, "grip");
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
