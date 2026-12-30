import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

// Four 53-bit factors with exponents in [-200, 200] have their lowest
// possible bit at -1008. Even the sum of 24 such terms fits at the high end.
const LOWER: number = powerOfTwo(-200);
const UPPER: number = powerOfTwo(200);

/** Whether an entry puts a minor of order at most four outside the safe product range. */
export function needsExactMinor(value: number): boolean {
  const magnitude: number = Math.abs(value);
  return magnitude > UPPER || (magnitude > 0 && magnitude < LOWER);
}
