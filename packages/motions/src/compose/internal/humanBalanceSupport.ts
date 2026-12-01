import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanBalanceReadingPlacement } from "./humanBalanceReadingPlacement";
import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/*
 * The engine's whole-body centre of mass of a posture and the support points
 * of its feet (the bearing outline of each, `readHumanFoot`), world metres.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter resolution: Optional exact FK workspace or lazy supplier borrowed
 * only from this synchronous same-body operation.
 * Parameter projection: Optional genuine same-body ROM metadata; every current
 * joint and goal still receives ordinary complete admission.
 * Returns: The centre and the support points.
 */
export function humanBalanceSupport(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  sides?: readonly AutoMovieHumanSide[],
): IAutoMovieMotionHumanBalance.ISupport {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    body,
    posture,
    resolution,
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
