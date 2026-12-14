/**
 * Nonnegative weighted priority, retaining the seed's zero-times-infinity
 * convention.
 */
export function weightAirborneQuadrature(
  values: readonly number[],
  weights: readonly number[],
): number {
  let result: number = 0;
  for (let i: number = 0; i < values.length; i++)
    if (values[i] !== 0 && weights[i] !== 0) result += values[i]! * weights[i]!;
  return result;
}
