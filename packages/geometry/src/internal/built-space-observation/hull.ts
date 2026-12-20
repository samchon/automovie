import type { IInterval } from "../built-space-slice/IInterval";

/**
 * The least interval holding every given one, or null when none is given;
 * exact for the pieces of one convex set.
 */
export function hull(parts: readonly (IInterval | null)[]): IInterval | null {
  let hulled: IInterval | null = null;
  for (const part of parts)
    if (part !== null)
      hulled =
        hulled === null
          ? part
          : {
              lo: Math.min(hulled.lo, part.lo),
              hi: Math.max(hulled.hi, part.hi),
            };
  return hulled;
}
