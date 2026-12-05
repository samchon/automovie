/**
 * Find the first crossing of a positive share on the projected arc. Only a new
 * maximum can be that crossing, so search the increasing maxima and interpolate
 * from the previous sample on the original arc, even when it doubles back.
 */
export function prepareSweep(along: readonly number[]): (ratio: number) => number {
  const segments: number = along.length - 1;
  const indices: number[] = [];
  let highest: number = 0;
  for (let i: number = 1; i <= segments; ++i) {
    const value: number = along[i]!;
    if (value > highest) {
      highest = value;
      indices.push(i);
    }
  }
  return (ratio: number): number => {
    if (ratio <= 0) return 0;
    if (!(ratio <= highest)) return 1;
    let first: number = 0;
    let last: number = indices.length - 1;
    while (first < last) {
      const middle: number = (first + last) >>> 1;
      if (along[indices[middle]!]! >= ratio) last = middle;
      else first = middle + 1;
    }
    const i: number = indices[first]!;
    const low: number = along[i - 1]!;
    const span: number = along[i]! - low;
    return (i - 1 + (span > 0 ? (ratio - low) / span : 1)) / segments;
  };
}
