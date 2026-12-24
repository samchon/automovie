/**
 * Add to a vertex's rest offset what its blend turns into a posed displacement.
 *
 * Linear blending flattens a vertex halfway between two joints that part by a
 * half turn, and no rest offset then moves it along the lost direction. The
 * offset is `transpose(A) (A transpose(A) + k)^-1 x`, whose damping `k` is zero
 * for a regular blend and grows as its volume vanishes.
 *
 * @param matrices Row-major 3 x 3 blends.
 * @param m Where the vertex's blend starts.
 * @param x The posed displacement's components.
 * @param offsets The rest offsets.
 * @param to Where the vertex's offset starts.
 * @reference Nakamura and Hanafusa 1986, "Inverse kinematic solutions with
 *   singularity robustness for robot manipulator control": the inverse, and the
 *   damping `k0 (1 - w / w0)^2` below a manipulability `w0`.
 */
export function restoreSkinOffset(
  matrices: Float64Array,
  m: number,
  x: number,
  y: number,
  z: number,
  offsets: Float64Array,
  to: number,
): void {
  if (x === 0 && y === 0 && z === 0) return;
  const a: number = matrices[m]!;
  const b: number = matrices[m + 1]!;
  const c: number = matrices[m + 2]!;
  const d: number = matrices[m + 3]!;
  const e: number = matrices[m + 4]!;
  const f: number = matrices[m + 5]!;
  const g: number = matrices[m + 6]!;
  const h: number = matrices[m + 7]!;
  const i: number = matrices[m + 8]!;
  const volume: number = Math.abs(
    a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g),
  );
  const near: number = Math.max(0, 1 - volume / REGULAR);
  const damping: number = DAMPING * near * near;
  // The symmetric product of the blend with its transpose, damped.
  const xx: number = a * a + b * b + c * c + damping;
  const yy: number = d * d + e * e + f * f + damping;
  const zz: number = g * g + h * h + i * i + damping;
  const xy: number = a * d + b * e + c * f;
  const xz: number = a * g + b * h + c * i;
  const yz: number = d * g + e * h + f * i;
  const p: number = yy * zz - yz * yz;
  const q: number = xz * yz - xy * zz;
  const r: number = xy * yz - xz * yy;
  const scale: number = 1 / (xx * p + xy * q + xz * r);
  const s: number = xy * xz - xx * yz;
  const u: number = scale * (p * x + q * y + r * z);
  const v: number = scale * (q * x + (xx * zz - xz * xz) * y + s * z);
  const w: number = scale * (r * x + s * y + (xx * yy - xy * xy) * z);
  offsets[to] = offsets[to]! + a * u + d * v + g * w;
  offsets[to + 1] = offsets[to + 1]! + b * u + e * v + h * w;
  offsets[to + 2] = offsets[to + 2]! + c * u + f * v + i * w;
}

/**
 * Volume scale of a blend from which its inverse is exact. A blend halfway
 * across a joint reaches it past a bend of 168 degrees.
 */
const REGULAR: number = 0.01;

/** Damping of a blend without volume, which bounds the inverse by 16. */
const DAMPING: number = 1e-3;
