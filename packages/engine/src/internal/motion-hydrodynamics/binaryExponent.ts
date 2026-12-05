/** Choose a binary exponent whose power of two is finite and nonzero. */
export function binaryExponent(magnitude: number): number {
  // log2 can round up to 1024 at the largest finite inputs.
  return Math.min(1023, Math.floor(Math.log2(magnitude)));
}
