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
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHeldSupportMaterial } from "./IHeldSupportMaterial";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { readHeldSupportHandMaterial } from "./readHeldSupportHandMaterial";

/*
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
    bones[AutoMovieEngineBoneIndex[hand]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    reference.worldRotation,
  );
  const local: IHeldSupportMaterial[] = readHeldSupportHandMaterial(body, bones, hand).map(
    (segment: IHeldSupportMaterial): IHeldSupportMaterial => {
      const pose: IAutoMovieRigidTransform = {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            segment.pose.position,
            reference.worldPosition,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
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
          position: AutoMovieEngineVector3.add(
            wrist.point,
            AutoMovieEngineQuaternion.rotateVector(
              wrist.rotation,
              part.pose.position,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            wrist.rotation,
            part.pose.rotation,
          ),
        },
      }),
    );
}
