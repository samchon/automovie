/**
 * Limit a region's Newton displacement before any interior face turns over.
 *
 * Smith, Bijective Parameterization with Free Boundaries (2015), §3.4.
 * Project each moving triangle onto its original posed plane. With edges
 * u, v, edge displacements p, q and n = u × v, the signed area is
 * proportional to n · ((u + t p) × (v + t q)) = c + b t + a t².
 * Use the 80% step to the first singularity from libigl v2.5.0
 * flip_avoiding_line_search. A common scale preserves relative motion.
 *
 * @param offsets Where each vertex's displacement starts in `shifts`, zero for
 * one that stays.
 */
export function implicitOrientationStep(
  positions: ArrayLike<number>,
  triangles: Int32Array,
  offsets: Int32Array,
  shifts: readonly number[],
): number {
  let step: number = 1;
  for (let t: number = 0; t < triangles.length; t += 3) {
    const i: number = triangles[t]!;
    const j: number = triangles[t + 1]!;
    const k: number = triangles[t + 2]!;
    // The first triple holds the zero displacement for stationary vertices.
    const r: number = offsets[i]!;
    const s: number = offsets[j]!;
    const w: number = offsets[k]!;
    if ((r | s | w) === 0) continue;
    const ux: number = positions[3 * j]! - positions[3 * i]!;
    const uy: number = positions[3 * j + 1]! - positions[3 * i + 1]!;
    const uz: number = positions[3 * j + 2]! - positions[3 * i + 2]!;
    const vx: number = positions[3 * k]! - positions[3 * i]!;
    const vy: number = positions[3 * k + 1]! - positions[3 * i + 1]!;
    const vz: number = positions[3 * k + 2]! - positions[3 * i + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const c: number = nx * nx + ny * ny + nz * nz;
    if (c === 0) continue; // No initial orientation to preserve.
    const px: number = shifts[s]! - shifts[r]!;
    const py: number = shifts[s + 1]! - shifts[r + 1]!;
    const pz: number = shifts[s + 2]! - shifts[r + 2]!;
    const qx: number = shifts[w]! - shifts[r]!;
    const qy: number = shifts[w + 1]! - shifts[r + 1]!;
    const qz: number = shifts[w + 2]! - shifts[r + 2]!;
    const b: number =
      nx * (py * vz - pz * vy + uy * qz - uz * qy) +
      ny * (pz * vx - px * vz + uz * qx - ux * qz) +
      nz * (px * vy - py * vx + ux * qy - uy * qx);
    const a: number =
      nx * (py * qz - pz * qy) +
      ny * (pz * qx - px * qz) +
      nz * (px * qy - py * qx);
    if (b >= 0 && a >= 0) continue;
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) continue;
    // c > 0. For b >= 0 only a < 0 can cross. Rationalize for
    // b < 0 to avoid cancellation and include linear area loss.
    const root: number = Math.sqrt(discriminant);
    const first: number = b < 0 ? (2 * c) / (root - b) : -(b + root) / (2 * a);
    step = Math.min(step, 0.8 * first);
  }
  return step;
}
