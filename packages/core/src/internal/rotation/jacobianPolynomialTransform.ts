import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Apply I+p[r]+q[r]^2 without allocating the two cross products.
 */
export function jacobianPolynomialTransform(
  r: IAutoMovieVector3,
  v: IAutoMovieVector3,
  p: number,
  q: number,
): IAutoMovieVector3 | null {
  const ax: number = r.y * v.z - r.z * v.y;
  const ay: number = r.z * v.x - r.x * v.z;
  const az: number = r.x * v.y - r.y * v.x;
  const result: IAutoMovieVector3 = {
    x: v.x + p * ax + q * (r.y * az - r.z * ay),
    y: v.y + p * ay + q * (r.z * ax - r.x * az),
    z: v.z + p * az + q * (r.x * ay - r.y * ax),
  };
  return result;
}
