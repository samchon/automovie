import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";

/*
 * How far the whole-body centre of mass lies ahead of the middle of the base
 * of support along a posture's heading, metres: the middle between the
 * rearmost and the foremost point of the feet where they bear
 * (`readHumanFoot`), so a heel lifted off the floor moves the middle forward
 * over the forefoot the body then stands on.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Returns: Metres; positive ahead.
 */
export function humanBalanceOffset(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): number {
  return humanBalanceReadingProjected(
    humanBalanceReadingPlacement(body, posture),
    posture.yaw,
  );
}
