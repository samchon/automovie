import type { IOutwardInterval } from "./IOutwardInterval";

/** Refuse an unrepresentable enclosure instead of returning an infinity. */
export function encloseOutwardInterval(
  low: number,
  high: number,
): IOutwardInterval {
  // An outward step can overflow at either end of the enclosure.
  if (low === -Infinity || high === Infinity || low > high)
    throw new Error("ordered enclosure is not representable");
  return [low, high];
}
