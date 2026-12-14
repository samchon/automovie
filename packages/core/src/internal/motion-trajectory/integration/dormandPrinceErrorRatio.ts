/**
 * One component's squared share of the error norm, zero for no error.
 * Parameter e: The component's error estimate.
 * Parameter scale: Its tolerance.
 * Returns: `(e / scale)²`, zero when `e` is zero.
 */
export function dormandPrinceErrorRatio(e: number, scale: number): number {
  return e === 0 ? 0 : (e / scale) ** 2;
}
