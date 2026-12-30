/** Find continuous row index where `places[row]` equals `targetPlace` (monotonic places). */
export function findRowByPlace(places: readonly number[], targetPlace: number): number {
  const n: number = places.length;
  if (n <= 1) return 0;
  const rising: boolean = places[n - 1]! >= places[0]!;
  if (rising ? targetPlace <= places[0]! : targetPlace >= places[0]!) return 0;
  if (rising ? targetPlace >= places[n - 1]! : targetPlace <= places[n - 1]!) return n - 1;
  // A plateau is addressed by its first interior sample in either direction.
  let low = 0;
  let high = n - 1;
  while (high - low > 1) {
    const mid = (low + high) >>> 1;
    if (rising ? places[mid]! < targetPlace : places[mid]! > targetPlace) low = mid;
    else high = mid;
  }
  return low + (targetPlace - places[low]!) / (places[high]! - places[low]!);
}
