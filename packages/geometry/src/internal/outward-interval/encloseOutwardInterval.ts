import type { IOutwardInterval } from "./IOutwardInterval";

/** Refuse an unrepresentable enclosure instead of returning an infinity. */
export function encloseOutwardInterval(
  low: number,
  high: number,
): IOutwardInterval {
  if (!Number.isFinite(low) || !Number.isFinite(high) || low > high)
    throw new Error("ordered enclosure is not representable");
  return [low, high];
}
