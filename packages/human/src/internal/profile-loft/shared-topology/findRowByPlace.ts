/** Find continuous row index where `places[row]` equals `targetPlace` (monotonic places). */
export function findRowByPlace(places: readonly number[], targetPlace: number): number {
  const n: number = places.length;
  if (n <= 1) return 0;
  const rising: boolean = places[n - 1]! >= places[0]!;
  if (rising) {
    if (targetPlace <= places[0]!) return 0;
    if (targetPlace >= places[n - 1]!) return n - 1;
    for (let i: number = 0; i < n - 1; ++i) {
      const a: number = places[i]!;
      const b: number = places[i + 1]!;
      if (targetPlace >= a && targetPlace <= b) {
        return b > a ? i + (targetPlace - a) / (b - a) : i;
      }
    }
    return n - 1;
  }
  if (targetPlace >= places[0]!) return 0;
  if (targetPlace <= places[n - 1]!) return n - 1;
  for (let i: number = 0; i < n - 1; ++i) {
    const a: number = places[i]!;
    const b: number = places[i + 1]!;
    if (targetPlace <= a && targetPlace >= b) {
      return a > b ? i + (a - targetPlace) / (a - b) : i;
    }
  }
  return n - 1;
}
