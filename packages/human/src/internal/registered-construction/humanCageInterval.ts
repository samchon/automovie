// Endpoints are kept bit-for-bit so adjacent spans own a single station.
export function humanCageInterval(a: number, b: number, spans: number): number[] {
  if (!(a < b)) throw new RangeError(`Unordered cage stations ${a} and ${b}`);
  return Array.from({ length: spans + 1 }, (_, i) => i === spans ? b : a + (b - a) * i / spans);
}
