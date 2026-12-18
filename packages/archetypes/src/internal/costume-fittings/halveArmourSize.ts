import { deriveArmourSize } from "./deriveArmourSize";

/** Half of an armour shell's size: its radius, or the reach from its middle. */
export function halveArmourSize(size: number, sign: 1 | -1 = 1): number {
  return deriveArmourSize([{ factor: sign === 1 ? 0.5 : -0.5, powers: { size: 1 } }], { size });
}
