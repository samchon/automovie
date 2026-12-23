/**
 * Hold back a region's push beside each face that it would turn over.
 *
 * Smith, Bijective Parameterization with Free Boundaries (2015), §3.4.
 * Project each moving triangle onto its original posed plane. With edges
 * u, v, edge displacements p, q and n = u × v, the signed area is
 * proportional to n · ((u + t p) × (v + t q)) = c + b t + a t². Hold the
 * triangle at 80% of the first singularity, the step of libigl v2.5.0
 * flip_avoiding_line_search.
 *
 * Own: one scale for a whole region would let a single face hold back every
 * contact of that region, and all of them would jump as that face comes and
 * goes. A face therefore holds its own corners, and the hold fades with the
 * distance at rest. It fades slowly enough that two neighbours' pushes differ
 * by at most `FADE` of the distance between them. Fading pushes can turn
 * another face over, so the check repeats. It moves nothing further and
 * scales pushes down alone. A common step ends the rare case that is left.
 *
 * @param rest Rest positions, whose distances a pose does not change.
 * @param positions Posed positions before the push.
 * @param triangles The region's triangles.
 * @param offsets Where each vertex's displacement starts in `shifts`, zero for
 * one that stays.
 * @param shifts The displacements, scaled in place. The first triple is zero.
 */
export function holdImplicitOrientation(
  rest: ArrayLike<number>,
  positions: ArrayLike<number>,
  triangles: Int32Array,
  offsets: Int32Array,
  shifts: number[],
): void {
  let longest: number = 0;
  for (let o: number = 3; o < shifts.length; o += 3)
    longest = Math.max(
      longest,
      Math.hypot(shifts[o]!, shifts[o + 1]!, shifts[o + 2]!),
    );
  /** Five numbers per held face: its scale, its middle and its reach. */
  const holds: number[] = [];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const step: number = hold(round === 0 ? FIRST : LATER);
    if (holds.length === 0) return;
    const last: boolean = round === ROUNDS - 1;
    for (let v: number = 0; v < offsets.length; ++v) {
      const o: number = offsets[v]!;
      if (o === 0) continue;
      const scale: number = last ? step : scaleOf(v);
      if (scale === 1) continue;
      for (let k: number = 0; k < 3; ++k) shifts[o + k] = scale * shifts[o + k]!;
    }
  }

  /** Collect the faces that turn over, and return the smallest scale. */
  function hold(margin: number): number {
    let step: number = 1;
    holds.length = 0;
    for (let t: number = 0; t < triangles.length; t += 3) {
      const i: number = triangles[t]!;
      const j: number = triangles[t + 1]!;
      const k: number = triangles[t + 2]!;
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
      const held: number = margin * first;
      if (held >= 1) continue;
      step = Math.min(step, held);
      const x: number = (rest[3 * i]! + rest[3 * j]! + rest[3 * k]!) / 3;
      const y: number = (rest[3 * i + 1]! + rest[3 * j + 1]! + rest[3 * k + 1]!) / 3;
      const z: number = (rest[3 * i + 2]! + rest[3 * j + 2]! + rest[3 * k + 2]!) / 3;
      holds.push(held, x, y, z, Math.max(away(i, x, y, z), away(j, x, y, z), away(k, x, y, z)));
    }
    return step;
  }

  function scaleOf(v: number): number {
    let scale: number = 1;
    for (let h: number = 0; h < holds.length; h += 5) {
      const held: number = holds[h]!;
      if (held >= scale) continue;
      const distance: number = away(v, holds[h + 1]!, holds[h + 2]!, holds[h + 3]!) - holds[h + 4]!;
      scale = Math.min(scale, distance > 0 ? held + (FADE / longest) * distance : held);
    }
    return scale;
  }

  function away(v: number, x: number, y: number, z: number): number {
    return Math.hypot(rest[3 * v]! - x, rest[3 * v + 1]! - y, rest[3 * v + 2]! - z);
  }
}

/** Share of the way to the first singularity that a face may go. */
const FIRST: number = 0.8;
/** The same share for the faces that the fading pushes disturb. */
const LATER: number = 1 / 1.1;
const FADE: number = 0.5;
const ROUNDS: number = 8;
