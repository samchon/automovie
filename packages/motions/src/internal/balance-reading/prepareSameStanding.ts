import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { plant } from "./plant";
import { samePoint } from "./samePoint";

/** Prepare the values that zero-tip reach and foot lowering read. */
export function prepareSameStanding(
  body: IAutoMovieMotionHumanLeanInto.IProps["body"],
  shoulder: "leftUpperArm" | "rightUpperArm",
  standing: IAutoMovieMotionHumanPosture,
): (posture: IAutoMovieMotionHumanPosture) => boolean {
  const { yaw, pitch, roll }: IAutoMovieMotionHumanPosture = standing;
  const root: IAutoMovieVector3 = { ...standing.root };
  const left: IAutoMovieVector3 | undefined = plant(standing.limbs.leftLeg);
  const right: IAutoMovieVector3 | undefined = plant(standing.limbs.rightLeg);
  const leftPoint: IAutoMovieVector3 | undefined =
    left === undefined ? undefined : { ...left };
  const rightPoint: IAutoMovieVector3 | undefined =
    right === undefined ? undefined : { ...right };
  const bones = new Set<AutoMovieHumanoidBone>(["hips"]);
  for (
    let bone: AutoMovieHumanoidBone | null | undefined = shoulder;
    bone !== null && bone !== undefined;
    bone = body.bones[AutoMovieEngineBoneIndex[bone]]?.parent
  )
    bones.add(bone);
  const joints = [...bones].map((bone) => {
    const angle = standing.joints[bone];
    return { bone, angle: angle === undefined ? undefined : [...angle] };
  });
  return (posture: IAutoMovieMotionHumanPosture): boolean =>
    posture === standing &&
    posture.rotation === undefined &&
    Object.is(posture.yaw, yaw) &&
    Object.is(posture.pitch, pitch) &&
    Object.is(posture.roll, roll) &&
    samePoint(root, posture.root) &&
    samePoint(leftPoint, plant(posture.limbs.leftLeg)) &&
    samePoint(rightPoint, plant(posture.limbs.rightLeg)) &&
    joints.every(({ bone, angle }): boolean => {
      const current = posture.joints[bone];
      return angle === undefined || current === undefined
        ? angle === current
        : Object.is(angle[0], current[0]) &&
            Object.is(angle[1], current[1]) &&
            Object.is(angle[2], current[2]);
    });
}
