/** A difference across opposite extremes can overflow before its square root. */
export function rootDistance(distance: number, station: number, pole: number): number {
  return distance === Infinity
    ? 2 * Math.sqrt(Math.abs(station / 4 - pole / 4))
    : Math.sqrt(distance);
}
