import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

/**
 * Ascending cut coordinates: the span's two ends and every lattice line
 * strictly inside it. A line that only rounding keeps from an end is that end.
 */
export function latticeCuts(
  min: number,
  max: number,
  origin: number,
  spacing: number,
  count: number,
  observe?: () => void,
): number[] {
  const lowEnd: number = min <= max ? min : max;
  const highEnd: number = min <= max ? max : min;
  if (lowEnd === highEnd) return [lowEnd];
  const rounding: number = nestedCoordinateRounding(
    Math.max(Math.abs(min), Math.abs(max), Math.abs(origin)),
  );
  const lo: number = lowEnd + rounding;
  const hi: number = highEnd - rounding;
  if (spacing === 0 || count <= 0 || !(lo < hi)) return [lowEnd, highEnd];
  const values: number[] = [lowEnd];
  let prev: number = lowEnd;
  if (spacing > 0) {
    let first: number = Math.max(0, Math.floor((lo - origin) / spacing) - 1);
    while (first < count && origin + first * spacing <= lo) ++first;
    let last: number = Math.min(count - 1, Math.ceil((hi - origin) / spacing) + 1);
    while (last >= first && origin + last * spacing >= hi) --last;
    for (let index: number = first; index <= last; ++index) {
      observe?.();
      const value: number = origin + index * spacing;
      if (value > lo && value < hi && value > prev) {
        values.push(value);
        prev = value;
      }
    }
  } else {
    let first: number = Math.max(0, Math.floor((hi - origin) / spacing) - 1);
    while (first < count && origin + first * spacing >= hi) ++first;
    let last: number = Math.min(count - 1, Math.ceil((lo - origin) / spacing) + 1);
    while (last >= first && origin + last * spacing <= lo) --last;
    for (let index: number = last; index >= first; --index) {
      observe?.();
      const value: number = origin + index * spacing;
      if (value > lo && value < hi && value > prev) {
        values.push(value);
        prev = value;
      }
    }
  }
  values.push(highEnd);
  return values;
}
