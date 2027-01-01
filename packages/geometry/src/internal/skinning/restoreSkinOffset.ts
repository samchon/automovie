import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Add to a vertex's rest offset what its blend turns into a posed displacement.
 *
 * Linear blending flattens a vertex halfway between two joints that part by a
 * half turn, and no rest offset then moves it along the lost direction. The
 * unrestricted inverse acts separately on each singular direction. It uses
 * the ordinary inverse down to scale 1/16, gain 16 down to 1/32, then the
 * damped response s/(s^2 + 1/1024) to zero. Thus the full-scale axis survives
 * even at a half turn. A finite length budget instead uses the original
 * half-degree regularization and a shared trust-region multiplier.
 *
 * @param matrices Row-major 3 x 3 blends.
 * @param m Where the vertex's blend starts.
 * @param x The posed displacement's components.
 * @param offsets The rest offsets.
 * @param to Where the vertex's offset starts.
 * @param longest The greatest length of what is added, above zero. Omit for relative gain 16.
 * @returns The residual length in posed units, zero for undamped inversion.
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
  // The symmetric product of the blend with its transpose, damped.
  const x2: number = a * a + b * b + c * c;
  const y2: number = d * d + e * e + f * f;
  const z2: number = g * g + h * h + i * i;
  const xy: number = a * d + b * e + c * f;
  const xz: number = a * g + b * h + c * i;
  const yz: number = d * g + e * h + f * i;
  const unrestricted = longest === Infinity;
  let damping = 0;
  const floor = unrestricted ? 1 / 256 : 1 / (MOST * MOST);
  if (Math.min(x2 - Math.abs(xy) - Math.abs(xz),
    y2 - Math.abs(xy) - Math.abs(yz), z2 - Math.abs(xz) - Math.abs(yz)) < floor) {
    const basis = unrestricted ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : undefined;
    const squares = blendScales(x2, y2, z2, xy, xz, yz, basis);
    const least = Math.max(0, Math.min(...squares));
    if (basis && least < floor) {
      // Apply the spectral function of A A^T before multiplying by A^T.
      // Equal eigenvalues have the same response in every orthogonal basis.
      let u = 0, v = 0, w = 0;
      for (let j = 0; j < 3; ++j) {
        const q = Math.max(0, squares[j]!);
        const factor = q >= 1 / 256 ? 1 / q :
          q >= 1 / 1024 ? 16 / Math.sqrt(q) : 1 / (q + 1 / 1024);
        const dx = basis[3 * j]!, dy = basis[3 * j + 1]!, dz = basis[3 * j + 2]!;
        const component = (dx * x + dy * y + dz * z) * factor;
        u += component * dx;
        v += component * dy;
        w += component * dz;
      }
      const ox = a * u + d * v + g * w;
      const oy = b * u + e * v + h * w;
      const oz = c * u + f * v + i * w;
      offsets[to] = offsets[to]! + ox;
      offsets[to + 1] = offsets[to + 1]! + oy;
      offsets[to + 2] = offsets[to + 2]! + oz;
      return hypotBinary64(x - (a * ox + b * oy + c * oz),
        y - (d * ox + e * oy + f * oz), z - (g * ox + h * oy + i * oz));
    }
    if (!unrestricted) damping = dampingOf(least);
  }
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
 * A rotation blended with rest can have two equal small scales. The cubic
 * loses their repeated root to cancellation. Diagonalize the Gram matrix
 * directly by Jacobi rotations, only where damping can be needed.
 *
 * Each rotation removes the largest off-diagonal entry while preserving
 * the sum of squares of the other two. Their total squared norm therefore
 * falls by at least a third until the entries are at rounding scale.
 */
function blendScales(
  x: number, y: number, z: number, xy: number, xz: number, yz: number,
  basis?: number[],
): [number, number, number] {
  function swap(j: number): void {
    if (!basis) return;
    for (let k = 0; k < 3; ++k)
      [basis[j + k], basis[6 + k]] = [basis[6 + k]!, basis[j + k]!];
  }
  const rounding: number = Number.EPSILON * Math.max(x, y, z);
  while (Math.max(Math.abs(xy), Math.abs(xz), Math.abs(yz)) > rounding) {
    if (Math.abs(xz) > Math.abs(xy)) {
      swap(3);
      [y, z] = [z, y];
      [xy, xz] = [xz, xy];
    }
    if (Math.abs(yz) > Math.abs(xy)) {
      swap(0);
      [x, z] = [z, x];
      [xy, yz] = [yz, xy];
    }
    const tau: number = (y - x) / (2 * xy);
    const tangent: number = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
    const cosine: number = 1 / Math.sqrt(1 + tangent * tangent);
    const sine: number = tangent * cosine;
    if (basis)
      for (let k = 0; k < 3; ++k) {
        const first = basis[k]!, second = basis[k + 3]!;
        basis[k] = cosine * first - sine * second;
        basis[k + 3] = sine * first + cosine * second;
      }
    x -= tangent * xy;
    y += tangent * xy;
    xy = 0;
    const previous: number = xz;
    xz = cosine * previous - sine * yz;
    yz = sine * previous + cosine * yz;
  }
  return [x, y, z];
}

/**
 * For finite length budgets, how many times longer a rest offset may be than the posed displacement it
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
