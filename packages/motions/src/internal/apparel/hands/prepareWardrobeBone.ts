import { AutoMovieEngineBoneIndex, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/*
 * Prepare the rigid grip and stationary facing of a bone at an admitted
 * posture.
 * Parameter body: The body.
 * Parameter name: The bone.
 * Returns: The bone's frame at a posture.
 */
export function prepareWardrobeBone(
  body: IAutoMovieMotionHumanBody,
  name: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const requested: readonly AutoMovieHumanoidBone[] = [name];
  const index: number = AutoMovieEngineBoneIndex[name];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform => {
    const resolution: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolve(posture);
    return AutoMovieEngineRigidTransform.bone(bones(resolution.pose)[index]!);
  };
}
