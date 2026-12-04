import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";
import { BALLET_POSITIONS_RELEVE } from "./BALLET_POSITIONS_RELEVE";

/**
 * Prepare a foot risen onto its ball.
 * Parameter body: The dancer's body.
 * Parameter side: Which foot.
 * Parameter flat: Its flat placement.
 * Returns: The placement for how far risen, `ratio` 0 flat to 1 on
 * demi-pointe, and the degrees turned about the ball since it rose, the ball
 * where it stood.
 */
export function prepareBalletPositionsRisen(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flat: IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number, turn?: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const ball: IAutoMovieVector3 = prepareHumanFootPoint(
    body,
    side,
    "ball",
  )()(flat);
  const heading: number = humanFootHeading(flat.rotation);
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "ball",
    });
  return (
    ratio: number,
    turn: number = 0,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (ratio === 0 && turn === 0) return flat;
    return pivot(ball, heading + turn, -BALLET_POSITIONS_RELEVE * ratio, BALLET_POSITIONS_RELEVE * ratio);
  };
}
