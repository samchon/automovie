/*
 * Whether converting a metre value to millimetres overflows binary64.
 */
export function overflowsMillimetres(value: number): boolean {
  return Math.abs(value * 1000) === Infinity;
}
