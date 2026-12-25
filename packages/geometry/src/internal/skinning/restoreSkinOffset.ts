import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Add to a vertex's rest offset what its blend turns into a posed displacement.
 *
 * Linear blending flattens a vertex halfway between two joints that part by a
 * half turn, and no rest offset then moves it along the lost direction. The
 * offset is `transpose(A) (A transpose(A) + k)^-1 x`, which lengthens a direction
 * that `A` scales by `s` by `s / (s^2 + k)`. The damping `k` is the least that
 * keeps this within `MOST`, and so is zero for a blend that needs none.
 *
 * @param matrices Row-major 3 x 3 blends.
 * @param m Where the vertex's blend starts.
 * @param x The posed displacement's components.
 * @param offsets The rest offsets.
 * @param to Where the vertex's offset starts.
 * @reference Nakamura and Hanafusa 1986, "Inverse kinematic solutions with
 *   singularity robustness for robot manipulator control": the damped inverse.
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
  const volume: number =
    a * (e * i - f * h) + b * (f * g - d * i) + c * (d * h - e * g);
  // The symmetric product of the blend with its transpose, damped.
  const x2: number = a * a + b * b + c * c;
  const y2: number = d * d + e * e + f * f;
  const z2: number = g * g + h * h + i * i;
  const xy: number = a * d + b * e + c * f;
  const xz: number = a * g + b * h + c * i;
  const yz: number = d * g + e * h + f * i;
  const damping: number = dampingOf(
    leastRoot(
      x2 + y2 + z2,
      x2 * y2 - xy * xy + x2 * z2 - xz * xz + y2 * z2 - yz * yz,
      volume * volume,
    ),
  );
  const xx: number = x2 + damping;
  const yy: number = y2 + damping;
  const zz: number = z2 + damping;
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
 * The least damping that keeps `s / (s^2 + k)` within `MOST` for the least scale
 * `s` of a blend and every larger one.
 *
 * @param square The square of the least scale.
 */
function dampingOf(square: number): number {
  const share: number = Math.min(1, MOST * Math.sqrt(square));
  return (share <= 0.5 ? 0.25 : share * (1 - share)) / (MOST * MOST);
}

/**
 * The least root of `x^3 - sum x^2 + pairs x - product`, whose roots are the
 * squares of a blend's three scales, or a number from `1 / MOST^2` up where the
 * root lies beyond.
 *
 * Every root is real and none is negative, so Newton's steps from zero rise to
 * the least one and never pass it.
 */
function leastRoot(sum: number, pairs: number, product: number): number {
  let root: number = 0;
  while (root * MOST * MOST < 1) {
    const value: number = product - root * (pairs - root * (sum - root));
    const slope: number = pairs - root * (2 * sum - 3 * root);
    if (!(value > 0 && slope > 0)) return root;
    const next: number = root + value / slope;
    if (next - root <= weldDistance(next)) return next;
    root = next;
  }
  return root;
}

/**
 * How many times longer a rest offset may be than the posed displacement it
 * makes. A blend halfway across a joint scales its flattest direction by the
 * cosine of half the bend, and so is inverted exactly up to a bend of 172
 * degrees.
 */
const MOST: number = 16;
