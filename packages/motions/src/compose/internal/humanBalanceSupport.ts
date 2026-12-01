import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/*
 * The engine's whole-body centre of mass of a posture and the support points
 * of its feet (the bearing outline of each, `readHumanFoot`), world metres.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter projection: Optional genuine same-body ROM metadata; every current
 * joint and goal still receives ordinary complete admission.
 * Returns: The centre and the support points.
 */
export function humanBalanceSupport(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  sides?: readonly AutoMovieHumanSide[],
): IAutoMovieMotionHumanBalance.ISupport {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    body,
    posture,
    projection,
    undefined,
    undefined,
    sides,
  );
  return {
    centre: placed.centre,
    points: placed.base,
  };
}
