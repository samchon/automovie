/**
 * Column-major world matrix with identity rotation and unit scale at a place.
 *
 * Written out by hand so resolver suites build fixtures without the
 * composition code they verify.
 */
export function translationMatrix(x: number, y: number, z: number): number[] {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}
