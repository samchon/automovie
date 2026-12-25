import type { IFoundTouch } from "./IFoundTouch";
import { touchKey } from "./touchKey";

/**
 * Count one round for each touch, or give it back to one that is found anew.
 *
 * A touch of a leg before had its round there, so nothing falls below zero for it.
 */
export function countTouches(
  counts: ReadonlyMap<string, number>,
  touches: readonly Pick<IFoundTouch, "meeting" | "a" | "b">[],
  by: 1 | -1,
): ReadonlyMap<string, number> {
  if (touches.length === 0) return counts;
  const counted: Map<string, number> = new Map(counts);
  for (const touch of touches) {
    const key: string = touchKey(touch);
    counted.set(key, Math.max(0, (counted.get(key) ?? 0) + by));
  }
  return counted;
}
