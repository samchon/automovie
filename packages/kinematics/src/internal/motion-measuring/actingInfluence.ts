import type { AutoMovieCompilerSide, IAutoMovieMotionInterval } from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";

/**
 * The name of something that pushes one of some bodies from outside within an interval, or
 * `null` when nothing does.
 *
 * No force of an influence stands in a motion, so a question about forces is open where one
 * acts. A push at a single moment has no time in which it acts.
 *
 * @param interval Seconds. Equal ends ask for one of them.
 */
export function actingInfluence(
  { influences }: IMeasureContext,
  bodies: Iterable<number>,
  { start, end }: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide = "right",
): string | null {
  for (const one of influences) {
    const meets: boolean = start === end
      ? holdsAt(one.during, start, side)
      : one.during.start < end && one.during.end > start;
    if (!meets) continue;
    for (const body of bodies)
      if (one.bodies.has(body)) return one.name;
  }
  return null;
}
