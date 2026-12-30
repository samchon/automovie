import { composeCurvature } from "../engineViewParameter/composeCurvature";
import type { IOutlineStation } from "./IOutlineStation";

/** Convert a private polynomial sample to station derivatives if both fit. */
export function applyOutlineStation(
  sample: [number, number, number],
  mapped: IOutlineStation,
): boolean {
  const change: [number, number] | null = mapped.change;
  if (change === null || Math.abs(change[0]) === Infinity || Math.abs(change[1]) === Infinity)
    return false;
  const first: number = sample[1] * change[0];
  if (Math.abs(first) === Infinity) return false;
  const second: number = composeCurvature(sample[2], sample[1], change[0], change[1]);
  if (Math.abs(second) === Infinity) return false;
  sample[1] = first;
  sample[2] = second;
  return true;
}
