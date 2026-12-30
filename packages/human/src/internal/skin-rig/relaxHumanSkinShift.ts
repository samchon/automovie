import type { IHumanSkinSprings } from "./IHumanSkinSprings";
import { prepareHumanSkinEdges } from "./prepareHumanSkinEdges";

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
  springs: IHumanSkinSprings,
  shift: Float64Array,
  edges: ReturnType<typeof prepareHumanSkinEdges> = prepareHumanSkinEdges(
    springs,
    shift.length,
  ),
): void {
  const { from, to, weight, want }: IHumanSkinSprings = springs;
  const length: number = shift.length;
  const { pairs, slots, diagonal, residual, step, image, strengths } = edges;
  diagonal.fill(0);
  residual.fill(0);
  step.fill(0);
  strengths.fill(0);
  // apply overwrites every component of image before reading it.
  /** What the springs make of a shift. */
  const edgeCount: number = strengths.length;
  function apply(x: Float64Array, out: Float64Array): void {
    for (let i: number = 0; i < length; i += 3) {
      const d: number = diagonal[i]!;
      out[i] = d * x[i]!;
      out[i + 1] = d * x[i + 1]!;
      out[i + 2] = d * x[i + 2]!;
    }
    for (let s: number = 0; s < edgeCount; ++s) {
      const a: number = pairs[2 * s]!;
      const b: number = pairs[2 * s + 1]!;
      const w: number = strengths[s]!;
      out[a] = out[a]! - w * x[b]!;
      out[a + 1] = out[a + 1]! - w * x[b + 1]!;
      out[a + 2] = out[a + 2]! - w * x[b + 2]!;
      out[b] = out[b]! - w * x[a]!;
      out[b + 1] = out[b + 1]! - w * x[a + 1]!;
      out[b + 2] = out[b + 2]! - w * x[a + 2]!;
    }
  }
  let first: number = 0;
  for (let s: number = 0; s < from.length; ++s) {
    const slot: number = slots[s]!;
    const w: number = weight[s]!;
    if (slot >= 0) strengths[slot] = strengths[slot]! + w;
    const a: number = 3 * from[s]!;
    const b: number = 3 * to[s]!;
    const wOff: number = 3 * s;
    if (a >= 0) diagonal[a] = diagonal[a]! + w;
    if (b >= 0) diagonal[b] = diagonal[b]! + w;
    // Unchanged springs still hold the neighbours together, but add no load.
    if (want[wOff] === 0 && want[wOff + 1] === 0 && want[wOff + 2] === 0) continue;
    const pull0: number = w * want[wOff]!;
    const pull1: number = w * want[wOff + 1]!;
    const pull2: number = w * want[wOff + 2]!;
    if (a >= 0) {
      residual[a] = residual[a]! + pull0;
      residual[a + 1] = residual[a + 1]! + pull1;
      residual[a + 2] = residual[a + 2]! + pull2;
    }
    if (b >= 0) {
      residual[b] = residual[b]! - pull0;
      residual[b + 1] = residual[b + 1]! - pull1;
      residual[b + 2] = residual[b + 2]! - pull2;
    }
  }
  apply(shift, image);
  let size: number = 0;
  for (let i: number = 0; i < length; i += 3) {
    // The three components share a diagonal. Divide and accumulate in
    // coordinate order to preserve the exact conjugate-gradient iterates.
    const d: number = diagonal[i]!;
    const rhs0: number = residual[i]!;
    const rhs1: number = residual[i + 1]!;
    const rhs2: number = residual[i + 2]!;
    first += (rhs0 * rhs0) / d;
    first += (rhs1 * rhs1) / d;
    first += (rhs2 * rhs2) / d;
    const r0: number = rhs0 - image[i]!;
    const r1: number = rhs1 - image[i + 1]!;
    const r2: number = rhs2 - image[i + 2]!;
    residual[i] = r0;
    residual[i + 1] = r1;
    residual[i + 2] = r2;
    size += (r0 * r0) / d;
    size += (r1 * r1) / d;
    size += (r2 * r2) / d;
  }
  let last: number = Infinity;
  const stopSize: number = PRECISION * first;
  for (let turn: number = 0; turn < TURNS; ++turn) {
    if (size <= stopSize) return;
    const beta: number = size / last;
    for (let i: number = 0; i < length; i += 3) {
      const d: number = diagonal[i]!;
      step[i] = residual[i]! / d + beta * step[i]!;
      step[i + 1] = residual[i + 1]! / d + beta * step[i + 1]!;
      step[i + 2] = residual[i + 2]! / d + beta * step[i + 2]!;
    }
    apply(step, image);
    let along: number = 0;
    for (let i: number = 0; i < length; ++i) along += step[i]! * image[i]!;
    const alpha: number = size / along;
    if (turn + 1 === TURNS) {
      for (let i: number = 0; i < length; ++i) {
        shift[i] = shift[i]! + alpha * step[i]!;
        residual[i] = residual[i]! - alpha * image[i]!;
      }
      return;
    }
    let nextSize: number = 0;
    for (let i: number = 0; i < length; i += 3) {
      const d: number = diagonal[i]!;
      shift[i] = shift[i]! + alpha * step[i]!;
      shift[i + 1] = shift[i + 1]! + alpha * step[i + 1]!;
      shift[i + 2] = shift[i + 2]! + alpha * step[i + 2]!;
      const r0: number = residual[i]! - alpha * image[i]!;
      const r1: number = residual[i + 1]! - alpha * image[i + 1]!;
      const r2: number = residual[i + 2]! - alpha * image[i + 2]!;
      residual[i] = r0;
      residual[i + 1] = r1;
      residual[i + 2] = r2;
      nextSize += (r0 * r0) / d;
      nextSize += (r1 * r1) / d;
      nextSize += (r2 * r2) / d;
    }
    last = size;
    size = nextSize;
  }
}

/** The residual's square falls to this share of what the wants alone leave, a hundredth of its length. */
const PRECISION: number = 1e-4;

/** More turns than any of these systems takes, so that rounding cannot hold the loop. */
const TURNS: number = 1000;
