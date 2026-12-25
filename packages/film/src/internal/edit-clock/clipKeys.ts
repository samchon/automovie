import type { IAutoMovieSequenceClipKey } from "@automovie/interface";

import { nearestKey } from "./nearestKey";

/**
 * The keys by which a clip covers what is under it.
 *
 * Keys that are in order and valid come back as they are. Of others, each key that
 * comes later than those before it counts, in its nearest valid form. Null when none
 * is left.
 */
export function clipKeys(
  keys: readonly IAutoMovieSequenceClipKey[],
): readonly IAutoMovieSequenceClipKey[] | null {
  const kept: IAutoMovieSequenceClipKey[] = [];
  let changed: boolean = false;
  for (const key of keys) {
    if (key.at >= 0 && key.at > (kept.at(-1)?.at ?? -1))
      kept.push(nearestKey(key));
    if (kept.at(-1) !== key) changed = true;
  }
  return !kept.length ? null : changed ? kept : keys;
}
