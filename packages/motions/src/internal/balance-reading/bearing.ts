import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";

/**
 * Whether a foot's heel socket bears beside its other sole sockets.
 */
export function bearing(
  sockets: readonly IAutoMovieMotionHumanFoot.ISocket[],
): boolean {
  return (
    sockets[0]!.point.y <=
    Math.min(sockets[1]!.point.y, sockets[2]!.point.y) + HUMAN_FOOT_BEARING
  );
}
