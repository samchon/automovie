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
): number[] {
  const values: number[] = [min, max];
  const rounding: number = nestedCoordinateRounding(
    Math.max(Math.abs(min), Math.abs(max), Math.abs(origin)),
  );
  for (let index: number = 0; index < count; ++index) {
    const value: number = origin + index * spacing;
    if (value > min + rounding && value < max - rounding)
      values.push(value);
  }
  return [...new Set(values)].sort(
    (left: number, right: number): number => left - right,
  );
}
