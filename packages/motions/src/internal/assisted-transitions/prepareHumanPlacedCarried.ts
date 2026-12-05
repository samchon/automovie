import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlacedCarryFrom } from "./prepareHumanPlacedCarryFrom";

/**
 * A point carried with the chest from one posture to another: where a point
 * that stood at `point` beside the chest of `standing` lies once the chest
 * has moved to where `posture` holds it. Arms held overhead through a side
 * bend ride the chest this way.
 * Parameter body: The body.
 * Parameter standing: The posture the point was stated on.
 * Returns: The reader of the point on a posture, as written so far, from that
 * posture and the point on `standing`, world metres.
 */
export function prepareHumanPlacedCarried(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const carry: ReturnType<typeof prepareHumanPlacedCarryFrom> =
    prepareHumanPlacedCarryFrom(body, standing);
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 => carry(posture)(point);
}
