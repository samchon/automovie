import type { ILoopSection } from "./ILoopSection";

/** Read the hyperbolic functions of the planar loop profile. */
export function loopSection(phase: number): ILoopSection {
  const exponential: number = Math.exp(-Math.abs(phase));
  return {
    tanh: Math.tanh(phase),
    sech: (2 * exponential) / (1 + exponential * exponential),
  };
}
