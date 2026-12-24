import type { TellWrap } from "./TellWrap";

/** How many bars a run is drawn in. A share of a bar or none is told, and whole ones are drawn. */
export function countBars(segments: number, tell: TellWrap): number {
  // N bars have N + 1 ends in one array.
  if (segments + 1 > 0xffffffff)
    throw new RangeError("The wrapping stations must fit in one array");
  const count: number = Math.max(1, Math.floor(segments));
  if (count !== segments)
    tell("range", "segments", `A run has whole bars, one at least. It is drawn in ${count}.`, segments);
  return count;
}
