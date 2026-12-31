import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IShotReader } from "./IShotReader";

/**
 * Select the held push on the same side of the cut for placement and inspection.
 * Reuse only the latest lookup in this shot, including a miss before the first push.
 */
export function prepareCameraPush(pushes: IShotReader["pushes"]): IShotReader["pushAt"] {
  if (pushes.length === 0) return () => undefined;
  let previous: number | undefined;
  let left: boolean = false;
  let held: IShotReader["pushes"][number] | undefined;
  return (second: number, side?: AutoMovieCompilerSide) => {
    const before: boolean = side === "left";
    if (previous === second && left === before) return held;
    let lo: number = 0;
    let hi: number = pushes.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      const time: number = pushes[mid]!.second;
      if (before ? time < second : time <= second) lo = mid + 1;
      else hi = mid;
    }
    previous = second;
    left = before;
    held = pushes[lo - 1];
    return held;
  };
}
