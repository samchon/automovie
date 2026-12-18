import { deriveArmourSize } from "./deriveArmourSize";

/** Half of an armour shell's size: its radius, or the reach from its middle. */
export function halveArmourSize(size: number): number {
  return deriveArmourSize([{ factor: 0.5, powers: { size: 1 } }], { size });
}
