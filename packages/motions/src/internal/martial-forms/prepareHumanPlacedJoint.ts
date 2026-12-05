import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";

/**
 * Where a joint of the trunk stands on a posture, world metres.
 * Parameter body: The body.
 * Parameter bone: A bone of the trunk, the head or a shoulder girdle, or an upper
 * arm, whose joint the girdle carries.
 * Returns: The reader of the joint's point on a posture, as written so far.
 */
export function prepareHumanPlacedJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, [bone]);
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    trunk(posture)[index]!.worldPosition;
}
