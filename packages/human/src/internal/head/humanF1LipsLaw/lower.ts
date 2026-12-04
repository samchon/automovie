import type { IMouth } from "./IMouth";
import { line } from "./line";

export function lower(mouth: IMouth, s: number): number {
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return line(mouth, s) - mouth.lower * (1 - t * t);
}
