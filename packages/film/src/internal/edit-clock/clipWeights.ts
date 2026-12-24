import type { IAutoMovieSequenceClipKey } from "@automovie/interface";

/**
 * The keys by which a clip covers what is under it.
 *
 * Keys that are in order and hold weights from 0 to 1 come back as they are. Of
 * others, each key that comes later than those before it counts, with the nearest
 * weight from 0 to 1. Null when none is left.
 */
export function clipWeights(
  keys: readonly IAutoMovieSequenceClipKey[],
): readonly IAutoMovieSequenceClipKey[] | null {
  const kept: IAutoMovieSequenceClipKey[] = [];
  let changed: boolean = false;
  for (const key of keys) {
    const weight: number = Math.min(1, Math.max(0, key.weight));
    if (key.at >= 0 && key.at > (kept.at(-1)?.at ??
      -1))
      kept.push(weight === key.weight ? key : { ...key, weight });
    if (kept.at(-1) !== key) changed = true;
  }
  return !kept.length ? null : changed ? kept : keys;
}
