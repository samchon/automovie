import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IWalkFootEnd } from "./walkFoot";

/*
 * The stationary sole point a swing departs from (`walkFoot.prepareSwing`): the
 * lowest of the heel, ball and toe sockets in the swing's authored release
 * posture, the heel when they tie.
 * Parameter body: The body.
 * Parameter side: The swinging foot.
 * Returns: The lowest socket and its world point, metres, of the foot's stance
 * at release.
 */
export function prepareWalkFootTakeoff(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (from: IWalkFootEnd) => IWalkFootTakeoffDeparture {
  const heel: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, side, "heel")();
  const ball: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(
    body,
    side,
    "ball",
  );
  const toe: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(
    body,
    side,
    "toe",
  );
  return (from: IWalkFootEnd): IWalkFootTakeoffDeparture => {
    const back: IWalkFootTakeoffDeparture = {
      socket: "heel",
      point: heel(from),
    };
    const middle: IAutoMovieVector3 = ball(from.toes)(from);
    const lower: IWalkFootTakeoffDeparture =
      middle.y < back.point.y ? { socket: "ball", point: middle } : back;
    const front: IAutoMovieVector3 = toe(from.toes)(from);
    return front.y < lower.point.y ? { socket: "toe", point: front } : lower;
  };
}

/*
 * The departure a swing reads.
 */

/*
 * The actual lowest authored sole socket and its starting position.
 */
export interface IWalkFootTakeoffDeparture {
  /*
   * The socket.
   */
  socket: IAutoMovieMotionHumanFoot.Socket;

  /*
   * Its world point at release, metres.
   */
  point: IAutoMovieVector3;
}
