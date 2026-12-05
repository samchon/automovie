/**
 * The configuration a ratio of the way from one to another
 * (`StateSpace::interpolate`, component by component).
 * Parameter a: The configuration at 0.
 * Parameter b: The configuration at 1.
 * Returns: The reader of the configuration.
 */
export function prepareLerp(
  a: readonly number[],
  b: readonly number[],
): (u: number) => number[] {
  return (u: number): number[] =>
    a.map((v: number, i: number): number => v + (b[i]! - v) * u);
}
