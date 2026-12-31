import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

/**
 * Prove that the angle between two normalized attitudes stays within a degree limit.
 *
 * The scalar product and the six minors of the two quaternion vectors have degree
 * six. The Euclidean length of the minors divided by the absolute scalar product
 * is the tangent of half the rotation error. A cone of one sign is convex, so it
 * suffices to contain its seven Bernstein controls. Work on the exact binary grid
 * and use 3.14159 as a lower bound on pi and x as a lower bound on tan(x).
 */
export function boundsProjection(
  source: Float64Array,
  fit: Float64Array,
  origin: number,
  start: number,
  end: number,
  degrees: number,
): boolean {
  // The refit of a steep rate can overflow, and the exact grid holds no such coefficient.
  if (degrees <= 0 || fit.some((value) => Math.abs(value) === Infinity)) return false;
  const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([
    1, origin, start, end, Math.min(degrees, 180), ...source, ...fit,
  ]);
  const g = grid[0]!;
  const offset = grid[2]! - grid[1]!;
  const width = grid[3]! - grid[2]!;
  const limit = grid[4]! * 314159n;
  const scale = g * 36000000n;
  // Scale all controls by g^4 and their binomial coefficients. In a
  // product, division by the common positive degree-six factor cancels.
  function controls(at: number, x: bigint): bigint[][] {
    const rows: bigint[][] = [[], [], [], []];
    for (let i = at; i < at + 16; i += 4) {
      const k0 = grid[i]! * g * g * g;
      const k1 = grid[i + 1]! * g * g;
      const k2 = grid[i + 2]! * g;
      const k3 = grid[i + 3]!;
      const a = k0 + x * (k1 + x * (k2 + x * k3));
      const b = width * (k1 + x * (2n * k2 + 3n * x * k3));
      const c = width * width * (k2 + 3n * x * k3);
      const d = width * width * width * k3;
      rows[0]!.push(a);
      rows[1]!.push(3n * a + b);
      rows[2]!.push(3n * a + 2n * b + c);
      rows[3]!.push(a + b + c + d);
    }
    return rows;
  }
  const left = controls(5, offset);
  const right = controls(21, 0n);
  let sign = 0n;
  for (let degree = 0; degree <= 6; ++degree) {
    let dot = 0n;
    const minors = [0n, 0n, 0n, 0n, 0n, 0n];
    for (let i = Math.max(0, degree - 3); i <= Math.min(3, degree); ++i) {
      const a = left[i]!;
      const b = right[degree - i]!;
      let at = 0;
      for (let j = 0; j < 4; ++j) {
        dot += a[j]! * b[j]!;
        for (let k = j + 1; k < 4; ++k)
          minors[at++]! += a[j]! * b[k]! - a[k]! * b[j]!;
      }
    }
    if (degree === 0) sign = dot < 0n ? -1n : 1n;
    if (sign * dot <= 0n) return false;
    let square = 0n;
    for (const value of minors) square += value * value;
    if (square * scale * scale > dot * dot * limit * limit) return false;
  }
  return true;
}
