import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingStretch } from "./ITimingStretch";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";

/** The refusal of a speed at an end that is above the greatest one. */
export function refuseEndSpeed(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  { speed, speedTrack }: IStraightLimits,
  { start, end }: ITimingStretch,
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  const greatest: number = Math.max(start, end);
  return refusePath({
    kind: "missed",
    value: greatest,
    expected: `A change of the parameter of at most ${speed} per second at both ends`,
    reason: `The speed at the ${start > end ? "begin" : "end"} is ${Number((greatest / speed).toPrecision(6))} times ${sayLimit(along, speedTrack, "speed")}.`,
    fix: "State a lower speed there or a greater limit.",
  });
}
