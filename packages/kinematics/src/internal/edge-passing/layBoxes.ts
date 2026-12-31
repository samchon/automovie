import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import { ANYWHERE } from "./ANYWHERE";
import type { IBoxed } from "./IBoxed";
import { NOWHERE } from "./NOWHERE";

/**
 * Lay boxes behind each other over the whole time of a staging. Something is nowhere where no box tells of it.
 *
 * @param found The boxes in order of time. None overlaps another one.
 */
export function layBoxes(
  whole: IAutoMovieMotionInterval,
  found: Iterable<IBoxed>,
): AutoMoviePhysicsLooseGrouping.IBoxes {
  const times: number[] = [whole.start];
  const boxes: number[] = [];
  const lay = (until: number, box: readonly number[]): void => {
    if (until <= times.at(-1)!) return;
    times.push(until);
    boxes.push(...box);
  };
  for (const { start, end, box } of found) {
    lay(start, NOWHERE);
    lay(end, box);
  }
  lay(whole.end, NOWHERE);
  // A staging without a length has no box, and then nothing bounds a place.
  if (boxes.length === 0) lay(whole.start + 1, ANYWHERE);
  return { times: Float64Array.from(times), boxes: Float64Array.from(boxes) };
}
