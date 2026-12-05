import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieMotionHumanFoot } from "@automovie/interface";
import type { IHumanFootOffsetBody } from "../../foot-support/IHumanFootOffsetBody";
import { prepareHumanFootPivotPlacement } from "../../foot-support/prepareHumanFootPivotPlacement";

import { POINT as KICK_BALL_POINT } from "./POINT";

/**
 * Prepare the kicking foot's placement at contact.
 * Parameter body: The body.
 * Parameter side: The kicking foot.
 * Returns: The reader of the placement by the ball's centre, world metres,
 * its radius, metres, and the kick's horizontal unit direction.
 */
export function prepareContact(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
): (
  centre: IAutoMovieVector3,
  radius: number,
  direction: IAutoMovieVector3,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (
    centre: IAutoMovieVector3,
    radius: number,
    direction: IAutoMovieVector3,
  ): IAutoMovieMotionHumanFoot.IPlacement =>
    pivot(
      AutoMovieEngineVector3.subtract(
        centre,
        AutoMovieEngineVector3.scale(direction, radius),
      ),
      (Math.atan2(direction.x, direction.z) * 180) / Math.PI,
      -KICK_BALL_POINT,
    );
}
