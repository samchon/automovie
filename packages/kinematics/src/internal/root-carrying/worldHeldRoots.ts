import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "./rootSections";
import { sourcesOfSection } from "./sourcesOfSection";

/**
 * Root sections that a world frame holds directly, by body and in rising order.
 *
 * A numeric giver in world axes is not enough: a shared grip and a moving derived bearer
 * also write their root in the world while reading the movement of other bodies.
 */
export function worldHeldRoots(
  timed: ITimed,
): Map<number, readonly IAutoMovieMotionInterval[]> {
  const held = new Map<number, IAutoMovieMotionInterval[]>();
  for (const section of rootSections(timed, true)) {
    if (typeof section.by !== "number" || section.holder !== -1) continue;
    if (sourcesOfSection(timed.staging, section).length !== 0) continue;
    const list = held.get(section.body);
    if (list) list.push(section.interval);
    else held.set(section.body, [section.interval]);
  }
  return held;
}
