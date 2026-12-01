import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/*
 * The static margin of stability of a posture: the horizontal distance from
 * the engine's whole-body centre of mass to the edge of the hull of base of
 * support, the feet's outlines where they bear (`readHumanFoot`) (Hof et al.
 * 2005, with zero velocity), positive inside.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Returns: Metres.
 */
export function humanBalanceMargin(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): number {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    body,
    posture,
  );
  return AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
    placed.centre,
    placed.base,
  );
}
