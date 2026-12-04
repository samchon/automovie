import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * Where support parts bear in one posture, dropped to the floor: the places
 * contacts without one keep, in the parts' order.
 */
export function prepareSupportContactOnFloors(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  const pinned: ReturnType<typeof preparePinnedMany> = preparePinnedMany(
    body,
    parts,
  );
  return (posture) =>
    pinned(posture).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.z,
      }),
    );
}

/*
 * Observe one candidate's part-origin frames without a goal or offset
 * substitution.
 */
function preparePinnedMany(
  body: IAutoMovieMotionHumanBody,
  parts: readonly IAutoMovieMotionHumanSupport.Part[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] {
  if (parts.length === 0) return (): IAutoMovieVector3[] => [];
  const requested: readonly AutoMovieHumanoidBone[] = parts.map(originOf);
  const indices: readonly number[] = requested.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );
  const bonesOf: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  return (posture) => {
    const bones: IAutoMovieResolvedBones = bonesOf(resolve(posture).pose);
    return indices.map(
      (index: number): IAutoMovieVector3 => bones[index]!.worldPosition,
    );
  };
}

/*
 * The bone whose origin a part is read at.
 */
function originOf(
  part: IAutoMovieMotionHumanSupport.Part,
): AutoMovieHumanoidBone {
  switch (part) {
    case "leftFoot":
      return "leftToes";
    case "rightFoot":
      return "rightToes";
    case "leftHand":
      return "leftHand";
    case "rightHand":
      return "rightHand";
    case "leftKnee":
      return "leftLowerLeg";
    case "rightKnee":
      return "rightLowerLeg";
    case "back":
    case "front":
    case "seat":
      return "hips";
  }
}
