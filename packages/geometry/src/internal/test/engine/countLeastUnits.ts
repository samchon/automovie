/**
 * A finite double as an exact whole number of `2^-1074`, the least positive double.
 *
 * It doubles the number until it is whole, so it shares no code with the exact
 * arithmetic that it checks.
 */
export function countLeastUnits(value: number): bigint {
  let whole: number = value;
  let doublings: number = 0;
  while (!Number.isInteger(whole)) {
    whole *= 2;
    ++doublings;
  }
  return BigInt(whole) << BigInt(1074 - doublings);
}
