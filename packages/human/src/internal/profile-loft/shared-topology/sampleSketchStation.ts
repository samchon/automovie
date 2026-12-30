/** Interpolate the station address along `places` at continuous row `rowF`. */
export function sampleSketchStation(
  places: readonly number[],
  rowF: number,
  periodicR: boolean = false,
): number {
  const n: number = places.length;
  if (n === 0) return rowF;
  if (periodicR) {
    const wrapped: number = ((rowF % n) + n) % n;
    const i0: number = Math.floor(wrapped);
    const t: number = wrapped - i0;
    return places[i0]! + t * (places[(i0 + 1) % n]! - places[i0]!);
  }
  const clamped: number = rowF <= 0 ? 0 : rowF >= n - 1 ? n - 1 : rowF;
  const i0: number = Math.floor(clamped);
  const i1: number = i0 + 1 >= n ? n - 1 : i0 + 1;
  return places[i0]! + (clamped - i0) * (places[i1]! - places[i0]!);
}
