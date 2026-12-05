import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import { humanBalanceReadingProjected } from "./humanBalanceReadingProjected";
import { prepareHumanBalanceReadingHeading } from "./prepareHumanBalanceReadingHeading";
import { prepareHumanBalanceReadingPlacement } from "./prepareHumanBalanceReadingPlacement";

/**
 * How far the whole-body centre of mass lies ahead of the middle of the base
 * of support along a posture's heading, metres: the middle between the
 * rearmost and the foremost point of the feet where they bear
 * (`readHumanFoot`), so a heel lifted off the floor moves the middle forward
 * over the forefoot the body then stands on.
 * Parameter body: The body.
 * Returns: The reader of a posture's offset, metres; positive ahead.
 */
export function prepareHumanBalanceOffset(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(body);
  const heading = prepareHumanBalanceReadingHeading();
  return (posture: IAutoMovieMotionHumanPosture): number =>
    humanBalanceReadingProjected(place(posture), heading(posture.yaw));
}
