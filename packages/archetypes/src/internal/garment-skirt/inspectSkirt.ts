import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * The admitted standing shell faces out from the vertical waist axis.
 * Reject an inverted or collapsed face rather than silently flipping it.
 */
export function inspectSkirt(
  topology: IAutoMovieGarmentTopology,
  p: Float64Array,
): number | null {
  const { particles, indices } = topology;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * particles[indices[i]!]!;
    const b: number = 3 * particles[indices[i + 1]!]!;
    const c: number = 3 * particles[indices[i + 2]!]!;
    const dx: number = p[b]! - p[a]!;
    const dy: number = p[b + 1]! - p[a + 1]!;
    const dz: number = p[b + 2]! - p[a + 2]!;
    const ex: number = p[c]! - p[a]!;
    const ey: number = p[c + 1]! - p[a + 1]!;
    const ez: number = p[c + 2]! - p[a + 2]!;
    const radial: number = (dy * ez -
      dz * ey) * p[a]! +
      (dx * ey -
      dy * ex) * p[a +
      2]!;
    if (!(radial > 0 && Number.isFinite(radial))) return i / 3;
  }
  return null;
}
