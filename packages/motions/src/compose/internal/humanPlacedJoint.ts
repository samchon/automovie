import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import type { IHumanPlacedFK } from "./IHumanPlacedFK";

/*
 * Where a joint of the trunk stands on a posture, world metres.
 * Parameter body: The body.
 * Parameter posture: The posture, as written so far.
 * Parameter bone: A bone of the trunk, the head or a shoulder girdle, or an upper
 * arm, whose joint the girdle carries.
 * Parameter resolution: Optional same-person FK source borrowed for this raw
 * observation only.
 * Returns: The joint's point.
 */
export function humanPlacedJoint(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
  resolution?: IHumanPlacedFK,
): IAutoMovieVector3 {
  return resolveHumanTrunk(
    body,
    posture,
    undefined,
    resolution,
    new Set<AutoMovieHumanoidBone>([bone]),
  ).get(bone)!.worldPosition;
}
