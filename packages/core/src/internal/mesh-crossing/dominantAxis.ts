/**
 * The axis to drop when flattening a plane with this normal, keeping area:
 * the first axis of largest magnitude.
 */
export function dominantAxis(normal: number[]): number {
  return [0, 1, 2].reduce((best: number, axis: number): number =>
    Math.abs(normal[axis]!) > Math.abs(normal[best]!) ? axis : best,
  );
}
