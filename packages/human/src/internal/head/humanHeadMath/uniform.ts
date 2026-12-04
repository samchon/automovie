export function uniform(a: number, b: number, n: number): number[] {
  return Array.from(
    { length: n },
    (_: unknown, i: number): number => a + ((b - a) * i) / (n - 1),
  );
}
