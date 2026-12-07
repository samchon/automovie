/** A coordinate vector plus another scaled: `a + s b`, componentwise. */
export function combineScaledCoordinates(
  a: readonly number[],
  b: readonly number[],
  s: number,
): number[] {
  return a.map((value: number, d: number): number => value + s * b[d]!);
}
