import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { frozenView as gymnasticsFlightFrozenView } from "./frozenView";

/**
 * A posture written by its achieved clinical angles, its limb goals cleared
 * and other raw fields kept under their original ownership.
 * Parameter body: The body.
 * Parameter posture: The posture, with or without limb goals.
 * Parameter projection: Optional genuine same-body ROM projector borrowed only
 * during this synchronous solve.
 * Returns: The raw view with actual clinical joints and no limb goals; other
 * raw fields, including any digit/rotation demands, remain unchanged.
 */
export function prepareFrozen(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture =>
    gymnasticsFlightFrozenView(posture, resolve(posture).pose);
}
