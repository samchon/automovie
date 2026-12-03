import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClimbStairsFlight,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanFootOffsetBody } from "../../posture/internal/IHumanFootOffsetBody";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * The flight of stairs a climb is planned on: its shape as the author gives it,
 * the flight resolved in the performer's starting floor frame, and the surface
 * height under a point. Read by the climb's plan (`climbStairs`) and by the
 * capture that checks soles against the treads.
 */

/*
 * The measurements and toe sockets used to resolve a flight.
 */
type FlightBody = IHumanFootOffsetBody & {
  /*
   * The body's reach and support scale, metres.
   */
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "hipHeight" | "footLength">;
};

/*
 * The flight's surface height under a point, in the performer's floor frame
 * at the start (`z` forward from the toes' middle).
 * Parameter flight: The fixed resolved stair geometry in its own floor frame.
 * Returns: The height of the floor, tread or landing at a forward local z,
 * metres.
 */
export function prepareClimbStairsFlightSurface(
  flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight,
): (z: number) => number {
  const sign: number = flight.direction === "up" ? 1 : -1;
  const first: number = flight.first;
  const count: number = flight.count;
  const tread: number = flight.tread;
  const riser: number = flight.riser;
  return (z: number): number => {
    if (z < first) return 0;
    const index: number = Math.min(count, Math.floor((z - first) / tread) + 1);
    return sign * index * riser;
  };
}

/*
 * The flight a set of parameters describes for a performer standing as its
 * entry has it.
 * Parameter body: The body.
 * Returns: The flight of a standing posture, the parameters and the first
 * nosing's distance ahead of the toes when the parameters give none, metres
 * (`stairs.start`).
 * When the rounded count is below one, or when the
 * riser or tread is outside what the body can climb.
 */
export function prepareClimbStairsFlightFlight(
  body: FlightBody,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "limbs">,
  params: IAutoMovieMotionHumanClimbStairsFlight.IStairs,
  start: number,
) => IAutoMovieMotionHumanClimbStairsFlight.IFlight {
  const highest: number = 0.35 * body.measure.hipHeight;
  const shallowest: number = 0.6 * body.measure.footLength;
  const leftToe: IFlightToe = prepareHumanFootPoint(body, "left", "toe")();
  const rightToe: IFlightToe = prepareHumanFootPoint(body, "right", "toe")();
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "limbs">,
    params: IAutoMovieMotionHumanClimbStairsFlight.IStairs,
    start: number,
  ): IAutoMovieMotionHumanClimbStairsFlight.IFlight => {
    const riser: number = params.riser ?? 0.17;
    const tread: number = params.tread ?? 0.28;
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole("count", params.count);
    AutoMovieMotionHumanRefusal.Bound.within("riser", riser, 0, highest, "m", "minimum");
    AutoMovieMotionHumanRefusal.Bound.least("tread", tread, shallowest, "m");
    const yaw: number = posture.yaw;
    const left: IAutoMovieHumanLimbGoal = posture.limbs.leftLeg!;
    const right: IAutoMovieHumanLimbGoal = posture.limbs.rightLeg!;
    const frame: IAutoMovieMotionHumanFrame = {
      origin: {
        x: (left.point.x + right.point.x) / 2,
        y: 0,
        z: (left.point.z + right.point.z) / 2,
      },
      yaw,
    };
    const local: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal(frame);
    const toe: number = Math.max(
      local(leftToe(footOf(left, yaw))).z,
      local(rightToe(footOf(right, yaw))).z,
    );
    return {
      frame,
      first: toe + (params.start ?? start),
      count,
      riser,
      tread,
      direction: params.direction ?? "up",
    };
  };
}

/*
 * The world point of a foot's toe.
 */
type IFlightToe = (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieVector3;

/*
 * A leg goal's foot, turned with the posture where the goal turns none.
 */
function footOf(
  goal: IAutoMovieHumanLimbGoal,
  yaw: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  return { ankle: goal.point, rotation: goal.rotation ?? humanFrameTurn(yaw) };
}
