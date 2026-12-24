import type { IUnitStep } from "./IUnitStep";
import { readTerm } from "./readTerm";

/** Rate of a step at a share times the time up to it, over what is done there. */
export function stepProduct(step: IUnitStep, share: number): number {
  const [done, rate] = readTerm(step, share, "left");
  return (share * rate) / done;
}
