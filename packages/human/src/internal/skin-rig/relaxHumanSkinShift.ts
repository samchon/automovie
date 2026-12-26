import type { IHumanSkinSprings } from "./IHumanSkinSprings";

/**
 * Find the smoothest shift of a skin that meets the changes asked of its edges.
 *
 * Minimise the sum over the springs of `weight |d(from) - d(to) - want|^2`. A
 * spring that wants nothing keeps two neighbours together, which makes the shift
 * harmonic where nothing is asked. Solved by conjugate gradients with the
 * diagonal as the preconditioner, from the shift that is given.
 *
 * @param springs The edges, each with its weight and the difference it wants.
 * @param shift Three components for each vertex that may move, in metres. The
 *   result replaces it.
 */
export function relaxHumanSkinShift(
  { from, to, weight, want }: IHumanSkinSprings,
  shift: Float64Array,
): void {
  const length: number = shift.length;
  const diagonal: Float64Array = new Float64Array(length);
  const residual: Float64Array = new Float64Array(length);
  const step: Float64Array = new Float64Array(length);
  const image: Float64Array = new Float64Array(length);
  // Two triangles share an edge, and one passage serves both.
  const edges: Map<number, number> = new Map();
  const ends: number[] = [];
  const pulls: number[] = [];
  for (let s: number = 0; s < from.length; ++s) {
    const [low, high]: [number, number] = [
      Math.min(from[s]!, to[s]!),
      Math.max(from[s]!, to[s]!),
    ];
    if (low < 0) continue;
    const key: number = low * length + high;
    const known: number | undefined = edges.get(key);
    if (known !== undefined) {
      pulls[known]! += weight[s]!;
      continue;
    }
    edges.set(key, pulls.length);
    pulls.push(weight[s]!);
    ends.push(3 * low, 3 * high);
  }
  const pairs: Int32Array = Int32Array.from(ends);
  const strengths: Float64Array = Float64Array.from(pulls);
  /** What the springs make of a shift. */
  function apply(x: Float64Array, out: Float64Array): void {
    for (let i: number = 0; i < length; ++i) out[i] = diagonal[i]! * x[i]!;
    for (let s: number = 0; s < strengths.length; ++s) {
      const a: number = pairs[2 * s]!;
      const b: number = pairs[2 * s + 1]!;
      const w: number = strengths[s]!;
      out[a]! -= w * x[b]!;
      out[a + 1]! -= w * x[b + 1]!;
      out[a + 2]! -= w * x[b + 2]!;
      out[b]! -= w * x[a]!;
      out[b + 1]! -= w * x[a + 1]!;
      out[b + 2]! -= w * x[a + 2]!;
    }
  }
  let first: number = 0;
  for (let s: number = 0; s < from.length; ++s)
    for (let axis: number = 0; axis < 3; ++axis) {
      const pull: number = weight[s]! * want[3 * s + axis]!;
      for (const [v, sign] of [
        [from[s]!, 1],
        [to[s]!, -1],
      ] as const) {
        if (v < 0) continue;
        diagonal[3 * v + axis]! += weight[s]!;
        residual[3 * v + axis]! += sign * pull;
      }
    }
  apply(shift, image);
  let size: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const d: number = diagonal[i]!;
    const rhs: number = residual[i]!;
    first += (rhs * rhs) / d;
    const r: number = rhs - image[i]!;
    residual[i] = r;
    size += (r * r) / d;
  }
  let last: number = Infinity;
  for (let turn: number = 0; turn < TURNS; ++turn) {
    if (size <= PRECISION * first) return;
    const beta: number = size / last;
    for (let i: number = 0; i < length; ++i)
      step[i] = residual[i]! / diagonal[i]! + beta * step[i]!;
    apply(step, image);
    let along: number = 0;
    for (let i: number = 0; i < length; ++i) along += step[i]! * image[i]!;
    const alpha: number = size / along;
    if (turn + 1 === TURNS) {
      for (let i: number = 0; i < length; ++i) {
        shift[i]! += alpha * step[i]!;
        residual[i]! -= alpha * image[i]!;
      }
      return;
    }
    let nextSize: number = 0;
    for (let i: number = 0; i < length; ++i) {
      shift[i]! += alpha * step[i]!;
      const r: number = residual[i]! - alpha * image[i]!;
      residual[i] = r;
      nextSize += (r * r) / diagonal[i]!;
    }
    last = size;
    size = nextSize;
  }
}

/** The residual's square falls to this share of what the wants alone leave, a hundredth of its length. */
const PRECISION: number = 1e-4;

/** More turns than any of these systems takes, so that rounding cannot hold the loop. */
const TURNS: number = 1000;
