import type { IAutoMovieMotionHumanHitTrack } from "@automovie/interface";

import { PREFIX as HUMAN_HIT_TRACK_PREFIX } from "./PREFIX";

/**
 * The name of a hit's track.
 * Parameter hit: The hit.
 * Returns: `hit:<on>` or `hit:<on>:<by>`.
 */
export function name(hit: IAutoMovieMotionHumanHitTrack.IHit): string {
  return hit.by === undefined
    ? `${HUMAN_HIT_TRACK_PREFIX}${hit.on}`
    : `${HUMAN_HIT_TRACK_PREFIX}${hit.on}:${hit.by}`;
}
