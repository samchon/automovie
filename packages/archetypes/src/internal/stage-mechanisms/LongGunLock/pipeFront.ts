import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * The front pipe's middle along the gun, metres: `ESTIMATES.rod.pipe` behind
 * the muzzle.
 * Parameter d: The gun's dimensions.
 * Returns: Its place along `+Z`.
 */
export function pipeFront(d: Drawn): number {
  return d.length! - ESTIMATES.rod.pipe;
}
