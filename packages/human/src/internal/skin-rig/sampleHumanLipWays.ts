/** Sample all components of both rims over the same lateral interval. */
export function sampleHumanLipWays(
  stations: readonly number[],
  ways: readonly (readonly number[])[],
  sums: readonly (readonly number[])[],
  z: number,
  away: number,
  values: Float64Array,
): void {
  const last: number = stations.length - 1;
  if (away === 0) {
    const low: number = locate(stations, z);
    if (low < 0 || low === last) {
      for (let k: number = 0; k < ways.length; ++k)
        values[k] = ways[k]![low < 0 ? 0 : last]!;
      return;
    }
    const t: number = (z -
      stations[low]!) /
      (stations[low +
      1]! -
      stations[low]!);
    for (let k: number = 0; k < ways.length; ++k) {
      const way: readonly number[] = ways[k]!;
      values[k] = way[low]! + t * (way[low + 1]! - way[low]!);
    }
    return;
  }
  const high: number = locate(stations, z + away);
  const low: number = locate(stations, z - away);
  const inv: number = 1 / (2 * away);
  for (let k: number = 0; k < ways.length; ++k) {
    const way: readonly number[] = ways[k]!;
    const sum: readonly number[] = sums[k]!;
    values[k] = (integrate(stations, way, sum, z + away, high) -
      integrate(stations, way, sum, z - away, low)) * inv;
  }
}

/** Left station of a segment, with constant extensions at either end. */
function locate(stations: readonly number[], z: number): number {
  let low: number = 0;
  let high: number = stations.length - 1;
  if (z <= stations[low]!) return -1;
  if (z >= stations[high]!) return high;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (stations[middle]! <= z) low = middle;
    else high = middle;
  }
  return low;
}

/** Integral to z on a strictly increasing sequence of stations. */
function integrate(
  stations: readonly number[],
  values: readonly number[],
  sums: readonly number[],
  z: number,
  low: number,
): number {
  if (low < 0) return (z - stations[0]!) * values[0]!;
  const along: number = z - stations[low]!;
  if (low === stations.length - 1) return sums[low]! + along * values[low]!;
  const span: number = stations[low + 1]! - stations[low]!;
  const slope: number = (values[low + 1]! - values[low]!) / span;
  return sums[low]! + along * (values[low]! + slope * along / 2);
}
