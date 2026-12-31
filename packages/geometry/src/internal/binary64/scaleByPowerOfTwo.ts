import { powerOfTwo } from "./binary64Operations/powerOfTwo";

const POW2_512: number = powerOfTwo(512);
const POW2_NEG512: number = powerOfTwo(-512);

/** Multiply `value` by `2^shift` exactly (splitting shifts beyond `±1020`). */
export function scaleByPowerOfTwo(value: number, shift: number): number {
  if (value === 0 || shift === 0) return value;
  if (shift > 1020) return value * POW2_512 * powerOfTwo(shift - 512);
  if (shift < -1020) return value * POW2_NEG512 * powerOfTwo(shift + 512);
  return value * powerOfTwo(shift);
}
