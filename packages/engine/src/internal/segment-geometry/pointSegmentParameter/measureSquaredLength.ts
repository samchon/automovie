/** Measure the residual in square metres. */
export function measureSquaredLength(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}
