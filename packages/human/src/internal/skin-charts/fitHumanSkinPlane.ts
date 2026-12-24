/**
 * Fit a plane normal to a set of points from their moments.
 *
 * @reference xatlas at f700c7790aaa030e794b52ba7791a05c085faf0c (MIT), source/xatlas/xatlas.cpp,
 *   `computeLeastSquaresNormal`, ported. Moments replace its pass over every point, and
 *   its tolerance of length is relative, so the fit does not depend on the unit;
 *   https://github.com/jpcy/xatlas
 * @reference Ernerfeldt 2015, "Fitting a plane to many points in 3D":
 *   the method; https://www.ilikebigbits.com/2015_03_04_plane_from_points.html
 *
 * @param moments Count, x, y, z, xx, xy, xz, yy, yz and zz sums.
 * @param toward Direction the returned normal must not oppose.
 * @returns The unit normal, or null when the points span no plane.
 */
export function fitHumanSkinPlane(
  moments: ArrayLike<number>,
  toward: ArrayLike<number>,
): [number, number, number] | null {
  const n: number = moments[0]!;
  const [x, y, z]: [number, number, number] = [
    moments[1]!,
    moments[2]!,
    moments[3]!,
  ];
  const xx: number = moments[4]! - (x * x) / n;
  const xy: number = moments[5]! - (x * y) / n;
  const xz: number = moments[6]! - (x * z) / n;
  const yy: number = moments[7]! - (y * y) / n;
  const yz: number = moments[8]! - (y * z) / n;
  const zz: number = moments[9]! - (z * z) / n;
  const detX: number = yy * zz - yz * yz;
  const detY: number = xx * zz - xz * xz;
  const detZ: number = xx * yy - xy * xy;
  const trace: number = xx + yy + zz;
  const largest: number = Math.max(detX, detY, detZ);
  if (largest <= 1e-12 * trace * trace) return null;
  // Take the best conditioned of the three solutions.
  const normal: [number, number, number] =
    largest === detX
      ? [detX, xz * yz - xy * zz, xy * yz - xz * yy]
      : largest === detY
        ? [xz * yz - xy * zz, detY, xy * xz - yz * xx]
        : [xy * yz - xz * yy, xy * xz - yz * xx, detZ];
  const facing: number = normal[0] * toward[0]! +
    normal[1] * toward[1]! +
    normal[2] * toward[2]!;
  const length: number = (facing < 0 ? -1 : 1) *
    Math.hypot(normal[0], normal[1], normal[2]);
  return [normal[0] / length, normal[1] / length, normal[2] / length];
}
