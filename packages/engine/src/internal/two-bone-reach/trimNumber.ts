/*
 * Six significant digits, trailing zeros dropped: a readable, stable number.
 */
export function trimNumber(value: number): string {
  return String(Number(value.toPrecision(6)));
}
