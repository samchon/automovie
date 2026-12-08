import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import { prepareHumanBalanceReadingPlacement } from "./prepareHumanBalanceReadingPlacement";

/**
 * The static margin of stability of a posture: the horizontal distance from
 * the engine's whole-body centre of mass to the edge of the hull of base of
 * support, the feet's outlines where they bear (`readHumanFoot`) (Hof et al.
 * 2005, with zero velocity), positive inside.
 * Parameter body: The body.
 * Returns: The reader of a posture's margin, metres.
 */
export function prepareHumanBalanceMargin(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(body);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
      placed.base,
    )(placed.centre);
  };
}
