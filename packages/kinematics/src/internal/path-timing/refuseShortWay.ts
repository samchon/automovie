import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingReach } from "./ITimingReach";
import { refusePath } from "./refusePath";
import { sayLimit } from "./sayLimit";

/**
 * The refusal of a way that is too short to change the speed.
 *
 * @param share The way that is needed over the one that there is.
 */
export function refuseShortWay(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  { track, by }: Pick<ITimingReach, "track" | "by">,
  share: number,
): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  const times: number = Number(share.toPrecision(6));
  return refusePath({
    kind: "missed",
    value: share,
    expected: "A way that is long enough to change the speed from the begin to the end",
    reason: `${sayLimit(along, track, by)} needs ${times} times this way to change the speed from the one at the begin to the one at the end.`,
    fix: "State a longer way, closer speeds at both ends or a greater limit.",
  });
}
