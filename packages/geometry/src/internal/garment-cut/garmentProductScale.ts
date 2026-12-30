import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

// Leave room for dot and cross products and sums over a whole rim. Multiplying
// by 2^600 takes even the smallest subnormal above the square root of 2^-1022.
const LARGE = powerOfTwo(450);
const SMALL = powerOfTwo(-450);
const UP = powerOfTwo(600);
const DOWN = powerOfTwo(-600);

/** Change length units exactly before taking a product of two cloth coordinates. */
export function garmentProductScale(largest: number): number {
  return largest > LARGE ? DOWN : largest > 0 && largest < SMALL ? UP : 1;
}
