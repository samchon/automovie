/**
 * A phase difference in [0, 1).
 */
export function wrapEquineSwimStroke(value: number): number {
  return value - Math.floor(value);
}
