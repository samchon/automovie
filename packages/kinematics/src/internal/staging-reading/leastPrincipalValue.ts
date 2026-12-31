import { AutoMovieGeometryMath } from "@automovie/geometry";

/** A third of a full turn, radians. */
const THIRD: number = (2 * Math.PI) / 3;

/**
 * Least principal value of a symmetric matrix of three rows, by the closed solution of
 * its cubic.
 *
 * @param entries `xx`, `yy`, `zz`, `yz`, `zx`, `xy`.
 * @reference O. K. Smith, "Eigenvalues of a symmetric 3 x 3 matrix", Communications of the ACM 4 (4), 1961, p. 168.
 */
export function leastPrincipalValue(
  entries: readonly [number, number, number, number, number, number],
): number {
  const [xx, yy, zz, yz, zx, xy] = entries;
  const mean: number = (xx + yy + zz) / 3;
  const [a, b, c] = [xx - mean, yy - mean, zz - mean];
  const size: number = Math.sqrt(
    (a * a + b * b + c * c + 2 * (yz * yz + zx * zx + xy * xy)) / 6,
  );
  if (size === 0) return mean;
  const half: number = (a * (b * c -
    yz * yz) - xy * (xy * c -
    yz * zx) +
    zx * (xy * yz -
    b * zx)) /
    (2 *
    size *
    size *
    size);
  const angle: number = AutoMovieGeometryMath.atan2(Math.sqrt(Math.max(0, 1 - half * half)), half) /
    3;
  return mean + 2 * size * AutoMovieGeometryMath.cos(angle + THIRD);
}
