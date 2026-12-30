/** Halve before subtracting when the span of a crossing overflows binary64. */
export function wideSectionFraction(a: number, b: number, station: number): number {
  const start: number = a * 0.5;
  const fraction: number = (station * 0.5 - start) / (b * 0.5 - start);
  if (fraction === 0 && station !== a)
    throw new RangeError("Section fraction underflows binary64.");
  return fraction;
}
