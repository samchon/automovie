import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IAutoMovieSolveSubdivisionLimit } from "../../geometry/sweep/IAutoMovieSolveSubdivisionLimit";
import { SOLVE_SUBDIVISION_LIMIT_TOLERANCE } from "./SOLVE_SUBDIVISION_LIMIT_TOLERANCE";

/**
 * Fit Catmull-Clark controls in place while keeping pinned targets.
 *
 * The limit stencils form a sparse system that is not symmetric. Each
 * coordinate is solved by BiCGSTAB with the diagonal as preconditioner (H. A.
 * van der Vorst, "Bi-CGSTAB: A Fast and Smoothly Converging Variant of Bi-CG
 * for the Solution of Nonsymmetric Linear Systems", SIAM J. Sci. Stat. Comput.
 * 13(2), 1992). It ends after as many steps as there are controls at most, and
 * then starts again from the measured error while that keeps halving. Where the
 * targets cannot be met, the controls that came nearest stay.
 *
 * @returns The largest distance between a free vertex's limit and its target.
 */
export function solveSubdivisionLimit(
  props: IAutoMovieSolveSubdivisionLimit.IProps,
): number {
  const { stencil, targets, free, positions, scratch: residuals } = props;
  const count: number = stencil.count;
  let extent: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = Infinity;
    let high: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      low = Math.min(low, targets[3 * i + axis]!);
      high = Math.max(high, targets[3 * i + axis]!);
    }
    extent = Math.max(extent, high - low);
  }
  const tolerance: number =
    SOLVE_SUBDIVISION_LIMIT_TOLERANCE * Math.max(extent, Number.MIN_VALUE);
  for (let k: number = 0; k < 3 * count; ++k) positions[k] = targets[k]!;

  // Write what the limits still miss, and return the most that one misses.
  function measure(): number {
    let error: number = 0;
    for (let i: number = 0; i < count; ++i) {
      if (free[i] === 0) {
        for (let axis: number = 0; axis < 3; ++axis)
          residuals[3 * i +
          axis] = 0;
        continue;
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        let limit: number = 0;
        for (
          let k: number = stencil.offsets[i]!;
          k < stencil.offsets[i + 1]!;
          ++k
        )
          limit +=
            stencil.weights[k]! * positions[3 * stencil.indices[k]! +
            axis]!;
        residuals[3 * i + axis] = targets[3 * i + axis]! - limit;
      }
      const miss: number = hypotBinary64(
        residuals[3 * i]!,
        residuals[3 * i + 1]!,
        residuals[3 * i + 2]!,
      );
      // A miss without a value stays, because nothing compares above it.
      if (miss > error || Number.isNaN(miss)) error = miss;
    }
    return error;
  }

  let error: number = measure();
  if (error <= tolerance) return error;

  const diagonal: Float64Array = new Float64Array(count).fill(1);
  for (let i: number = 0; i < count; ++i)
    for (let k: number = stencil.offsets[i]!; k < stencil.offsets[i + 1]!; ++k)
      if (stencil.indices[k] === i && stencil.weights[k] !== 0)
        diagonal[i] = stencil.weights[k]!;
  const residual: Float64Array = new Float64Array(count);
  const shadow: Float64Array = new Float64Array(count);
  const direction: Float64Array = new Float64Array(count);
  const step: Float64Array = new Float64Array(count);
  const image: Float64Array = new Float64Array(count);
  const refined: Float64Array = new Float64Array(count);
  function dot(a: Float64Array, b: Float64Array): number {
    let sum: number = 0;
    for (let i: number = 0; i < count; ++i) sum += a[i]! * b[i]!;
    return sum;
  }
  // The preconditioned direction and its image under the free rows.
  function apply(
    source: Float64Array,
    scaled: Float64Array,
    target: Float64Array,
  ): void {
    for (let i: number = 0; i < count; ++i)
      scaled[i] = source[i]! / diagonal[i]!;
    for (let i: number = 0; i < count; ++i) {
      let sum: number = 0;
      if (free[i] !== 0)
        for (
          let k: number = stencil.offsets[i]!;
          k < stencil.offsets[i +
          1]!;
          ++k
        )
          sum += stencil.weights[k]! * scaled[stencil.indices[k]!]!;
      target[i] = sum;
    }
  }
  function largest(values: Float64Array): number {
    return values.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  }
  function solveAxis(axis: number): void {
    // Two coordinates that miss by half the tolerance and a third keep the
    // length of the miss below it.
    const goal: number = tolerance / 2;
    for (let i: number = 0; i < count; ++i)
      residual[i] = residuals[3 * i +
      axis]!;
    if (largest(residual) <= goal) return;
    shadow.set(residual);
    direction.set(residual);
    let along: number = dot(shadow, residual);
    for (let round: number = 0; round < count; ++round) {
      apply(direction, step, image);
      const pace: number = along / dot(shadow, image);
      if (!Number.isFinite(pace)) return;
      for (let i: number = 0; i < count; ++i) {
        positions[3 * i + axis]! += pace * step[i]!;
        residual[i]! -= pace * image[i]!;
      }
      if (largest(residual) <= goal) return;
      apply(residual, step, refined);
      const square: number = dot(refined, refined);
      const damping: number = dot(refined, residual) / square;
      if (!Number.isFinite(damping)) return;
      for (let i: number = 0; i < count; ++i) {
        positions[3 * i + axis]! += damping * step[i]!;
        residual[i]! -= damping * refined[i]!;
      }
      if (largest(residual) <= goal) return;
      const next: number = dot(shadow, residual);
      const turn: number = (next / along) * (pace / damping);
      if (!Number.isFinite(turn)) return;
      for (let i: number = 0; i < count; ++i)
        direction[i] =
          residual[i]! + turn * (direction[i]! -
          damping * image[i]!);
      along = next;
    }
  }

  const kept: Float64Array = new Float64Array(3 * count);
  for (;;) {
    const before: number = error;
    for (let k: number = 0; k < kept.length; ++k) kept[k] = positions[k]!;
    for (let axis: number = 0; axis < 3; ++axis) solveAxis(axis);
    error = measure();
    if (error <= tolerance) return error;
    if (error <= before / 2) continue;
    if (error < before) return error;
    for (let k: number = 0; k < kept.length; ++k) positions[k] = kept[k]!;
    return before;
  }
}
