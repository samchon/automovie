import type { IWardrobeFootClock } from "../../dressing/internal/IWardrobeFootClock";

/** Convert an action second between corresponding stationary phase keys. */
export function prepareFootwearTime(
  from: IWardrobeFootClock,
  to: IWardrobeFootClock,
): (t: number) => number {
  const approach: number = to.opening / from.opening;
  const pass: number = (to.clear - to.opening) / (from.clear - from.opening);
  const settle: number = (to.end - to.clear) / (from.end - from.clear);
  return (t: number): number => {
    if (t < from.opening) return t * approach;
    if (t < from.clear) return to.opening + (t - from.opening) * pass;
    if (t < from.end) return to.clear + (t - from.clear) * settle;
    return to.end;
  };
}
