import type { IEasedStep } from "./IEasedStep";
import { readEasedStep } from "./readEasedStep";

/**
 * Speed at a share times the time up to it, over the way up to it.
 *
 * It is 3 up to the first bend, where the step is a pure cube, and falls from there
 * to 0 at the end.
 */
export function easedProduct(step: IEasedStep, share: number): number {
  if (share <= step.bends[0]) return 3;
  const [value, speed] = readEasedStep(step, share);
  return (share * speed) / value;
}
