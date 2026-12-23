/**
 * Limit each connected patch of a region's displacement before any of its
 * faces turns over.
 *
 * Smith, Bijective Parameterization with Free Boundaries (2015), §3.4.
 * Project each moving triangle onto its skinned plane. With edges
 * u, v, edge displacements p, q and n = u × v, the signed area is
 * proportional to n · ((u + t p) × (v + t q)) = c + b t + a t².
 * Use the 80% step to the first singularity from libigl v2.5.0
 * flip_avoiding_line_search. A common scale preserves relative motion within
 * a patch.
 *
 * Own: faces join their moved corners to one patch, and so do the vertices at
 * one place. A face that would turn holds back its own patch alone.
 *
 * @param skinned Skinned positions, metres. No face turns against them.
 * @param positions The surface to displace, metres.
 * @param triangles The region's triangles as vertex triples.
 * @param offsets Each moved vertex's place in `shifts`. The first triple there
 *   is zero and belongs to every other vertex.
 * @param shifts Displacements in metres, scaled in place.
 * @param copies The groups of the region's vertices that share one place.
 * @returns Whether a patch was held back.
 */
export function implicitOrientationStep(
  skinned: ArrayLike<number>,
  positions: ArrayLike<number>,
  triangles: Int32Array,
  offsets: ReadonlyMap<number, number>,
  shifts: number[],
  copies: readonly (readonly number[])[],
): boolean {
  const patches: Int32Array = Int32Array.from(
    { length: shifts.length / 3 },
    (_, i: number): number => i,
  );
  const patchOf = (offset: number): number => {
    let at: number = offset / 3;
    while (patches[at] !== at) at = patches[at] = patches[patches[at]!]!;
    return at;
  };
  const join = (a: number, b: number): void => {
    if (a !== 0 && b !== 0) patches[patchOf(a)] = patchOf(b);
  };
  for (const group of copies)
    for (let i: number = 1; i < group.length; ++i)
      join(offsets.get(group[0]!) ?? 0, offsets.get(group[i]!) ?? 0);
  for (let t: number = 0; t < triangles.length; t += 3) {
    const a: number = offsets.get(triangles[t]!) ?? 0;
    const b: number = offsets.get(triangles[t + 1]!) ?? 0;
    const c: number = offsets.get(triangles[t + 2]!) ?? 0;
    join(a, b);
    join(b, c);
    join(c, a);
  }
  const steps: Float64Array = new Float64Array(patches.length).fill(1);
  for (let t: number = 0; t < triangles.length; t += 3) {
    const i: number = triangles[t]!;
    const j: number = triangles[t + 1]!;
    const k: number = triangles[t + 2]!;
    // The first triple holds the zero displacement for stationary vertices.
    const r: number = offsets.get(i) ?? 0;
    const s: number = offsets.get(j) ?? 0;
    const w: number = offsets.get(k) ?? 0;
    if (r === 0 && s === 0 && w === 0) continue;
    const ux: number = positions[3 * j]! - positions[3 * i]!;
    const uy: number = positions[3 * j + 1]! - positions[3 * i + 1]!;
    const uz: number = positions[3 * j + 2]! - positions[3 * i + 2]!;
    const vx: number = positions[3 * k]! - positions[3 * i]!;
    const vy: number = positions[3 * k + 1]! - positions[3 * i + 1]!;
    const vz: number = positions[3 * k + 2]! - positions[3 * i + 2]!;
    const [nx, ny, nz]: [number, number, number] = normalOf(i, j, k);
    const c: number =
      nx * (uy * vz - uz * vy) + ny * (uz * vx - ux * vz) + nz * (ux * vy - uy * vx);
    if (c <= 0) continue; // No orientation to preserve.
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
    const patch: number = patchOf(r || s || w);
    steps[patch] = Math.min(steps[patch]!, 0.8 * first);
  }
  for (let i: number = 3; i < shifts.length; ++i)
    shifts[i] = shifts[i]! * steps[patchOf(i - (i % 3))]!;
  return steps.some((step: number): boolean => step < 1);

  function normalOf(i: number, j: number, k: number): [number, number, number] {
    const at = (v: number, d: number): number =>
      skinned[3 * v + d]! - skinned[3 * i + d]!;
    return [
      at(j, 1) * at(k, 2) - at(j, 2) * at(k, 1),
      at(j, 2) * at(k, 0) - at(j, 0) * at(k, 2),
      at(j, 0) * at(k, 1) - at(j, 1) * at(k, 0),
    ];
  }
}
