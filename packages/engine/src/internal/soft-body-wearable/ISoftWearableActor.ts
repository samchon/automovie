import type { IAutoMovieResolvedBone } from "@automovie/interface";

/**
 * One frame actor's resolved bones by bone index, and whether the frame named
 * each bone more than once.
 */
export interface ISoftWearableActor {
  records: readonly (IAutoMovieResolvedBone | undefined)[];
  repeated: readonly boolean[];
}
