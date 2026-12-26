import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { groupClocks } from "./groupClocks";

/**
 * Numbers of the moments whose absolute second nobody states.
 *
 * An elapsed time may still be known between two of these moments.
 */
export function listFree(
  staging: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): ReadonlySet<number> {
  const clocks: Int32Array = groupClocks(staging);
  const free: Set<number> = new Set();
  for (let at: number = 0; at < clocks.length; ++at)
    if (clocks[at] !== 0) free.add(at);
  return free;
}
