import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";
import { shareOfDone } from "./shareOfDone";

/**
 * Seconds by which the next movement begins before the target, so that it does not use up
 * the way to it, in closed form.
 *
 * @param step The step of the next movement.
 * @param share The share at which it meets its own target.
 * @param gap Seconds between both targets.
 * @param stated Seconds that are stated.
 * @param ratio Its way over the one before, along that one. Against it, it is below 0.
 */
export function earlyLead(
  step: IUnitStep,
  share: number,
  gap: number,
  stated: number,
  ratio: number,
): number {
  if (stated === 0 || ratio <= 0) return stated;
  const [met] = readTerm(step, share, "left");
  const atStated: number = readTerm(step, (share * stated) / (gap + stated), "left")[0];
  if (ratio * atStated <= MOST_DONE * met) return stated;
  const at: number = shareOfDone(step, (MOST_DONE * met) / ratio);
  return Math.min(stated, Math.max(0, (at * gap) / (share - at)));
}

/**
 * Most of the way to a target that the next movement may have done when it is met.
 *
 * A choice. At 1 the movement before would vanish, and beyond it the coordinate would go
 * back first. It is a share, so it holds for every size.
 */
const MOST_DONE = 0.5;
