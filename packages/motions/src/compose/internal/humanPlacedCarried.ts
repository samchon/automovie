import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedCarryFrom } from "./humanPlacedCarryFrom";
import type { IHumanPlacedFK } from "./IHumanPlacedFK";

/*
 * A point carried with the chest from one posture to another: where a point
 * that stood at `point` beside the chest of `standing` lies once the chest
 * has moved to where `posture` holds it. Arms held overhead through a side
 * bend ride the chest this way.
 * Parameter body: The body.
 * Parameter standing: The posture the point was stated on.
 * Parameter posture: The posture, as written so far.
 * Parameter point: The point on `standing`, world metres.
 * Parameter resolution: Optional same-person FK loan borrowed only by the current
 * chest observation; the source standing read remains cold.
 * Returns: The point on `posture`, world metres.
 */
export function humanPlacedCarried(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  resolution?: IHumanPlacedFK,
): IAutoMovieVector3 {
  return humanPlacedCarryFrom(body, standing)(posture, resolution)(point);
}
