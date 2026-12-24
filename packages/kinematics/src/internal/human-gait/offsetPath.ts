import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitKnot } from "./IGaitKnot";
import { placeLevel } from "./placeLevel";

/**
 * Move a path to the place kept beside it, seen after a reaction time.
 *
 * @param path Another performer's path.
 * @param offset Metres from that performer, +X to their left and +Z ahead of
 *   them.
 * @param delay Seconds before the follower answers a change.
 */
export function offsetPath(
  path: readonly IGaitKnot[],
  offset: IAutoMovieVector3,
  delay: number,
): IGaitKnot[] {
  return path.map(
    ({ second, position, heading }: IGaitKnot): IGaitKnot => ({
      second: second + delay,
      heading,
      position: placeLevel(position, heading, offset).position,
    }),
  );
}
