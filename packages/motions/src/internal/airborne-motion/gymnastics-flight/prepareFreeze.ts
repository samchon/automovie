import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { IFreezeResult } from "./IFreezeResult";
import { frozenView as gymnasticsFlightFrozenView } from "./frozenView";

/**
 * Resolve one actual source once and expose its original frozen clinical view
 * beside the actual canonical pose, so a caller can also read its COM.
 * Parameter body: The unchanged canonical body.
 * Parameter posture: The original raw posture, whose complete goals still resolve
 * before freezing.
 * Parameter projection: Optional genuine same-body ROM projector borrowed only
 * for this source query.
 * Returns: The raw view with limb goals cleared and the same actual resolver
 * pose; copied clinical tuples are separate from canonical joint records,
 * while other raw fields, including any digit/rotation demands, retain
 * frozen's original borrowed ownership.
 */
export function prepareFreeze(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IFreezeResult {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture: IAutoMovieMotionHumanPosture): IFreezeResult => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    return { posture: gymnasticsFlightFrozenView(posture, pose), pose };
  };
}
