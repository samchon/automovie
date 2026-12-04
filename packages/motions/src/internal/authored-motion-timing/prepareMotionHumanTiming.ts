import type { IAutoMovieMotionHumanTiming } from "@automovie/interface";

import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";

/*
 * The time of a movement to a place, by the rule the place asks for.
 * Parameter place: Whether the place is solid, and its width when it has one.
 * Returns: The reader of the seconds, from the metres travelled.
 */
export function prepareMotionHumanTiming(
  place: IAutoMovieMotionHumanTiming.IOfPlace,
): (distance: number) => number {
  return place.solid && place.width !== undefined
    ? prepareHumanTimingAimed(place.width)
    : humanTimingTransport;
}
