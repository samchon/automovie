import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import type { IPrepareHumanFloorRestRest } from "../floor-support/IPrepareHumanFloorRestRest";
import { prepareLowestHumanColliders } from "../../internal/collider-placement/bounds/prepareLowestHumanColliders";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Prepare one unchanged body's reader of how a posture rests on a level
 * support: the root height that puts its lowest collider at zero, and the
 * named bone's place relative to the root.
 *
 * Each read resolves the posture once, its root height ignored, and reads the
 * exact world bounds of every collider (`prepareHumanColliderMinima`), so a
 * lying, rolling or falling body touches its support with whatever part is
 * lowest at that second. The demanded bones are fixed here, so the forward
 * kinematics of every read evaluates only the colliders' and the pivot's
 * ancestry.
 * Parameter body: The canonical body, unchanged for the owning plan.
 * Parameter pivot: The bone whose place each read reports, when any.
 * Returns: A reader of a posture. Its resolved pose uses the body's own
 * range projector, as does the posture resolver.
 */
export function prepareHumanFloorRest(
  body: IAutoMovieMotionHumanBody,
  pivot?: AutoMovieHumanoidBone,
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IPrepareHumanFloorRestRest {
  const colliding: AutoMovieHumanoidBone[] = [...body.colliders.bones];
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    pivot === undefined || colliding.some((bone): boolean => bone === pivot)
      ? colliding
      : [...colliding, pivot],
  );
  const index: number | undefined =
    pivot === undefined ? undefined : AutoMovieEngineBoneIndex[pivot];
  const minimum: (bones: IAutoMovieResolvedBones) => number =
    prepareLowestHumanColliders(body);
  const resolve = prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IPrepareHumanFloorRestRest => {
    const lifted: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: { ...posture.root, y: 0 },
    };
    const bones: IAutoMovieResolvedBones = frames(resolve(lifted).pose);
    const floor: number = -minimum(bones);
    if (index === undefined) return { floor };
    const at: IAutoMovieVector3 = bones[index]!.worldPosition;
    return {
      floor,
      pivot: { x: at.x - lifted.root.x, y: at.y, z: at.z - lifted.root.z },
    };
  };
}
