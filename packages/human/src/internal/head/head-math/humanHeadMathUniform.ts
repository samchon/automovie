/**
 * Stations from `a` to `b`, `n` of them at uniform spacing, both ends
 * included: the layers of a span whose pitch is the same everywhere.
 *
 * @param a First station, millimetres.
 * @param b Last station, millimetres.
 * @param n Number of stations, at least 2.
 * @returns The stations, `a` first.
 */
export function humanHeadMathUniform(
  a: number,
  b: number,
  n: number,
): number[] {
  return Array.from(
    { length: n },
    (_: unknown, i: number): number => a + ((b - a) * i) / (n - 1),
  );
}
