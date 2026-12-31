import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import { isTouch } from "./isTouch";

/**
 * Index touches once for the declarations of a play. Keep source order on
 * ties and for unsorted inputs. A missed claim still needs the whole list.
 */
export function prepareTouchWindow(
  events: readonly IAutoMovieStagedEvent[],
): (window?: IAutoMovieMotionInterval) => Iterable<IAutoMovieStagedEvent> {
  const touches: IAutoMovieStagedEvent[] = [];
  let ordered = true;
  let last = -Infinity;
  for (const event of events) {
    if (!isTouch(event)) continue;
    if (!(event.second >= last)) ordered = false;
    last = event.second;
    touches.push(event);
  }
  return function* (window?: IAutoMovieMotionInterval): IterableIterator<IAutoMovieStagedEvent> {
    if (!window || !ordered) {
      yield* touches;
      return;
    }
    let low = 0;
    let high = touches.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (touches[middle]!.second < window.start) low = middle + 1;
      else high = middle;
    }
    for (let index = low; index < touches.length; ++index) {
      const event = touches[index]!;
      if (event.second > window.end) break;
      yield event;
    }
  };
}
