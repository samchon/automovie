import type { IOutlineStation } from "./IOutlineStation";

/** Convert a private polynomial sample to station derivatives if both fit. */
export function applyOutlineStation(
  sample: [number, number, number],
  mapped: IOutlineStation,
): boolean {
  const change: [number, number] | null = mapped.change;
  if (change === null || !mapped.representable ||
    !(Math.abs(sample[1]) <= mapped.slopeLimit) ||
    !(Math.abs(sample[2]) <= mapped.curvatureLimit)) return false;
  const second: number = sample[2] * change[0] * change[0];
  const extra: number = sample[1] * change[1];
  if (!(Math.abs(second) <= Number.MAX_VALUE - Math.abs(extra))) return false;
  sample[1] *= change[0];
  sample[2] = second + extra;
  return true;
}
