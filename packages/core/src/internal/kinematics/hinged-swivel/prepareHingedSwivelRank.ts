/**
 * Prepare a tie width for the bucket of a deviation under it: `floor(deviation
 * / tie)`, the quantisation `fitChainBend` ranks its residuals by. Monotone,
 * so a lower bound's bucket is at most its exact value's.
 */
export function prepareHingedSwivelRank(
  tie: number,
): (
  deviation: number,
) => number {
  return (deviation: number): number => Math.floor(deviation / tie);
}
