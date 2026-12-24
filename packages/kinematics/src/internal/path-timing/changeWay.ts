/**
 * How far a way goes while its squared speed changes evenly from the lower to the higher one.
 *
 * Where nothing changes the speed both are the same, and the change takes no way.
 */
export function changeWay(low: number, high: number, pull: number): number {
  return pull === 0 ? 0 : Math.max(0, high - low) / (2 * pull);
}
