import type { IMouth } from "./IMouth";

export function line(mouth: IMouth, s: number): number {
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return -mouth.fall * t * t;
}
