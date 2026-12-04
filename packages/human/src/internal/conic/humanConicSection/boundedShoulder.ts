import { clamp } from "./clamp";
import { FAIR } from "./FAIR";

/** Confine a stored shoulder under the arc's known lower limit. */
export function boundedShoulder(value: number, least: number): number {
  return Math.min(FAIR, Math.max(least, clamp(value)));
}
