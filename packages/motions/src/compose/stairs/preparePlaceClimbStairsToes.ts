import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanFootHeadingPitch,
} from "../../posture/internal/IHumanFootHeadingPitch";
import type {
  IHumanFootOffsetBody,
} from "../../posture/internal/IHumanFootOffsetBody";
import {
  humanFootHeadingPitch,
} from "../../posture/internal/humanFootHeadingPitch";
import {
  prepareHumanFootPivotPlacement,
} from "../../posture/internal/prepareHumanFootPivotPlacement";
import {
  prepareHumanFootPoint,
} from "../../posture/internal/prepareHumanFootPoint";

/*
 * A scheduled foot with its heel risen about its ball by a toe extension, the
 * toes taking back the pitch the foot gave up (closed form).
 * Parameter body: The body's rest joints and sole sockets.
 * Parameter side: The foot.
 * Returns: The placement of a foot as scheduled and its toe extension, degrees.
 */
export function preparePlaceClimbStairsToes(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
): (
  scheduled: IAutoMovieMotionHumanFoot.IPlacement,
  flexion: number,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const ball: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "mtp")();
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "mtp",
    });
  return (
    scheduled: IAutoMovieMotionHumanFoot.IPlacement,
    flexion: number,
  ): IAutoMovieMotionHumanFoot.IPlacement => {
    if (flexion === 0) return scheduled;
    const turned: IHumanFootHeadingPitch = humanFootHeadingPitch(
      scheduled.rotation,
    );
    return pivot(ball(scheduled), turned.heading, turned.pitch - flexion);
  };
}
