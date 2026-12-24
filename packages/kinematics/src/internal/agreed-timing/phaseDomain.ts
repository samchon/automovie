import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

import type { IDurationDomain } from "../path-timing/IDurationDomain";

// Translate only the first phase into film seconds. The open endpoints
// remain admissible (Ruckig 14c9814f, include/ruckig/block.hpp:134-145,
// calculator_target.hpp:126-176 and test/test_target.cpp:405-434).
export function phaseDomain(
  offset: number,
  least: number,
  pinned: boolean,
  gaps: readonly IAutoMovieMotionJointTiming.IBlocked[] | undefined,
): IDurationDomain | null {
  const minimum: number = offset + least;
  if (!(least >= 0 &&
    minimum < Infinity &&
    (least === 0 ||
    minimum > offset)))
    return null;
  let maximum: number | undefined = pinned ? minimum : undefined;
  const blocked: [number, number][] = [];
  for (const { left, right } of gaps ?? []) {
    const low: number = offset + left;
    if (!(left >= 0 &&
      low < Infinity &&
      (left === 0 ||
      low > offset)))
      return null;
    if (right === null)
      maximum = maximum === undefined ? low : Math.min(maximum, low);
    else blocked.push([low, offset + right]);
  }
  return { minimum, maximum, blocked };
}
