import type { IMomentGround } from "./IMomentGround";

/**
 * The given moments and all that wait for one of them.
 *
 * A moment with a decided second waits for nothing.
 *
 * @param seconds Second of each moment that is decided, `null` for one to be found.
 */
export function waitingMoments(
  { waits }: IMomentGround,
  seconds: readonly (number | null)[],
  first: Iterable<number>,
): ReadonlySet<number> {
  const found: Set<number> = new Set(first);
  // A set that grows while it is walked is walked to its end.
  for (const moment of found)
    for (const later of waits[moment])
      if (seconds[later] === null) found.add(later);
  return found;
}
