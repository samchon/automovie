import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHeldSupportMaterial } from "./IHeldSupportMaterial";
import { readHeldSupportHandMaterial } from "./readHeldSupportHandMaterial";

/**
 * Retain a solved palm and fingers' wrist-local materials for one grip
 * search.
 */
export function readHeldSupportMaterial(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): (wrist: IAutoMovieMotionHumanHand.IWrist) => IHeldSupportMaterial[] {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(pose);
  const reference: IAutoMovieResolvedBone =
    bones[AutoMovieCoreBoneIndex[hand]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    reference.worldRotation,
  );
  const local: IHeldSupportMaterial[] = readHeldSupportHandMaterial(body, bones, hand).map(
    (segment: IHeldSupportMaterial): IHeldSupportMaterial => {
      const pose: IAutoMovieRigidTransform = {
        position: AutoMovieCoreQuaternion.rotateVector(
          inverse,
          AutoMovieCoreVector3.subtract(
            segment.pose.position,
            reference.worldPosition,
          ),
        ),
        rotation: AutoMovieCoreQuaternion.multiply(
          inverse,
          segment.pose.rotation,
        ),
      };
      return { shape: segment.shape, pose };
    },
  );
  return (wrist: IAutoMovieMotionHumanHand.IWrist): IHeldSupportMaterial[] =>
    local.map(
      (part: IHeldSupportMaterial): IHeldSupportMaterial => ({
        shape: part.shape,
        pose: {
          position: AutoMovieCoreVector3.add(
            wrist.point,
            AutoMovieCoreQuaternion.rotateVector(
              wrist.rotation,
              part.pose.position,
            ),
          ),
          rotation: AutoMovieCoreQuaternion.multiply(
            wrist.rotation,
            part.pose.rotation,
          ),
        },
      }),
    );
}
