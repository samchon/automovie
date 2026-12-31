import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Add to a vertex's rest offset what its blend turns into a posed displacement.
 *
 * Linear blending flattens a vertex halfway between two joints that part by a
 * half turn, and no rest offset then moves it along the lost direction. The
 * offset is `transpose(A) (A transpose(A) + k)^-1 x`, which lengthens a direction
 * that `A` scales by `s` by `s / (s^2 + k)`. The damping `k` is the least that
 * keeps this within `MOST`, and so is zero for a blend that needs none. An offset
 * that would still be longer than `longest` takes the damping that gives it that
 * length. No offset of that length comes nearer to the posed displacement.
 *
 * @param matrices Row-major 3 x 3 blends.
 * @param m Where the vertex's blend starts.
 * @param x The posed displacement's components.
 * @param offsets The rest offsets.
 * @param to Where the vertex's offset starts.
 * @param longest The greatest length of what is added, above zero. Without it only `MOST` limits it.
 * @returns How far the blended offset stays short of the posed displacement, in its unit. With
 *   `y = (A transpose(A) + k)^-1 x` the offset gives `A transpose(A) y = x - k y`, so this is the
 *   length of `k y`. It is zero where nothing is damped.
 * @reference Nakamura and Hanafusa 1986, "Inverse kinematic solutions with
 *   singularity robustness for robot manipulator control": the damped inverse.
 * @reference Moré and Sorensen 1983, "Computing a trust region step", doi 10.1137/0904038:
 *   the nearest answer of a limited length and Newton's steps on the inverse of its length.
 */
export function restoreSkinOffset(
  matrices: Float64Array,
  m: number,
  x: number,
  y: number,
  z: number,
  offsets: Float64Array,
  to: number,
  longest: number = Infinity,
): number {
  if (x === 0 && y === 0 && z === 0) return 0;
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
  let damping: number = dampingOf(
    leastRoot(
      x2 + y2 + z2,
      x2 * y2 - xy * xy + x2 * z2 - xz * xz + y2 * z2 - yz * yz,
      volume * volume,
    ),
  );
  while (true) {
    const xx: number = x2 + damping;
    const yy: number = y2 + damping;
    const zz: number = z2 + damping;
    const p: number = yy * zz - yz * yz;
    const q: number = xz * yz - xy * zz;
    const r: number = xy * yz - xz * yy;
    const s: number = xy * xz - xx * yz;
    const l: number = xx * zz - xz * xz;
    const n: number = xx * yy - xy * xy;
    const scale: number = 1 / (xx * p + xy * q + xz * r);
    const u: number = scale * (p * x + q * y + r * z);
    const v: number = scale * (q * x + l * y + s * z);
    const w: number = scale * (r * x + s * y + n * z);
    const ox: number = a * u + d * v + g * w;
    const oy: number = b * u + e * v + h * w;
    const oz: number = c * u + f * v + i * w;
    const square: number = ox * ox + oy * oy + oz * oz;
    if (square > longest * longest) {
      // Newton's steps on the inverse of the length. That is concave in the damping, so they
      // rise to the root and never pass it.
      const ku: number = scale * (p * u + q * v + r * w);
      const kv: number = scale * (q * u + l * v + s * w);
      const kw: number = scale * (r * u + s * v + n * w);
      const fall: number =
        ox * (a * ku + d * kv + g * kw) +
        oy * (b * ku + e * kv + h * kw) +
        oz * (c * ku + f * kv + i * kw);
      const more: number = (Math.sqrt(square) / longest - 1) * (square / fall);
      if (more > weldDistance(damping + more)) {
        damping += more;
        continue;
      }
    }
    offsets[to] = offsets[to]! + ox;
    offsets[to + 1] = offsets[to + 1]! + oy;
    offsets[to + 2] = offsets[to + 2]! + oz;
    return damping === 0 ? 0 : damping * hypotBinary64(u, v, w);
  }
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
    if (value <= 0 || slope <= 0) return root;
    const next: number = root + value / slope;
    if (next - root <= weldDistance(next)) return next;
    root = next;
  }
  return root;
}

/**
 * How many times longer a rest offset may be than the posed displacement it
 * makes, about 229.
 *
 * A blend halfway across a joint scales its flattest direction by the cosine of
 * half the bend, which is zero at a half turn. A drawn rotation is the same as
 * another within half a degree, so a joint that stands nearer than that to the
 * half turn does not tell which way the lost direction points. The limit is the
 * inverse of the scale half a degree before the half turn. Every bend up to there
 * is inverted exactly.
 */
const MOST: number = 1 / sinBinary64(Math.PI / 720);
