import type {
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cubicHermiteSpeedBound } from "../motion-speed-bounds/cubicHermiteSpeedBound";
import { toTuple } from "../vectors/vector3";

/** Bound the velocity of the displayed position curve over a finite span. */
export function windFlightSpeed(
  flight: IAutoMovieProjectileFlight,
  span: IAutoMovieProjectileFirstContact.ISpan,
): number {
  let speed: number = 0;
  let t: number = Math.max(0, span.start);
  while (t < span.end) {
    const interval: IAutoMovieProjectileDragInterval = flight.interval(t);
    const { start, end, startState, endState } = interval;
    if (end <= t)
      throw new RangeError("projectile drag interval does not advance");
    const first: IAutoMovieVector3 = startState.position;
    const last: IAutoMovieVector3 = endState.position;
    speed = Math.max(
      speed,
      cubicHermiteSpeedBound(
        [0, 0, 0],
        toTuple(startState.velocity),
        [last.x - first.x, last.y - first.y, last.z - first.z],
        toTuple(endState.velocity),
        end - start,
      ),
    );
    t = end;
  }
  return speed;
}
