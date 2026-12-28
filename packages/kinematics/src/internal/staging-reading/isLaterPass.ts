import { BESIDE_PASSES } from "./BESIDE_PASSES";

/** Whether an address with this pass lies behind the first pass of the cycle, so that the cycle may end before it. */
export function isLaterPass(pass: number): boolean {
  return pass > 0 || pass === BESIDE_PASSES.after;
}
