
/** FastTwoSum, Ogita, Rump and Oishi (2005), algorithm 3.2. */
export function readGjkSumError(a: number, b: number, value: number): number {
  // Order the magnitudes to keep the residual exact under gradual underflow.
  return Math.abs(a) >= Math.abs(b) ? b - (value - a) : a - (value - b);
}
