import type { IAutoMovieMotionHumanTiming } from "@automovie/interface";

import { humanTimingTransport } from "./humanTimingTransport";
import { humanTimingAimed } from "./humanTimingAimed";

/*
 * The time of a movement to a place, by the rule the place asks for.
 * Parameter distance: Metres travelled.
 * Parameter place: Whether the place is solid, and its width when it has one.
 * Returns: Seconds.
 */
export function motionHumanTiming(
  distance: number,
  place: IAutoMovieMotionHumanTiming.IOfPlace,
): number {
  return place.solid && place.width !== undefined
    ? humanTimingAimed(distance, place.width)
    : humanTimingTransport(distance);
}
