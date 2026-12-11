import type { IAutoMovieMotionHumanFlight, IAutoMovieVector3 } from "@automovie/interface";

import { JUMP_PUSH_DESCENT } from "../jump/JUMP_PUSH_DESCENT";
import { JUMP_PUSH_SPEED_LIMIT } from "../jump/JUMP_PUSH_SPEED_LIMIT";
import { positive } from "./positive";

/** Share the airborne advance with the measured horizontal push distance. */
export function flightVelocityFromPush(
  flight: IAutoMovieMotionHumanFlight.ISolved,
  seconds: number,
): IAutoMovieVector3 {
  positive("push", seconds, "s");
  const propulsion: number = seconds - seconds * JUMP_PUSH_DESCENT;
  const travel: number = flight.duration + propulsion / JUMP_PUSH_SPEED_LIMIT;
  const scale: number = flight.duration / travel;
  return {
    x: flight.velocity.x * scale,
    y: flight.velocity.y,
    z: flight.velocity.z * scale,
  };
}
