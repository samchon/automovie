/**
 * A segment's signed width, measured at half scale when subtraction overflows.
 */
export function usableSpan(from: number, to: number): number {
  const width: number = to - from;
  return Math.abs(width) !== Infinity ? width : to * 0.5 - from * 0.5;
}
