import type { IAutoMovieSolveSubdivisionLimit } from "@automovie/interface";

import type { ISubdivisionLimitPositions } from "./ISubdivisionLimitPositions";
import { SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS } from "./SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS";
import { SOLVE_SUBDIVISION_LIMIT_TOLERANCE } from "./SOLVE_SUBDIVISION_LIMIT_TOLERANCE";

/** Fit Catmull-Clark controls in place while keeping pinned targets. */
export function solveSubdivisionLimit(
  props: IAutoMovieSolveSubdivisionLimit.IProps,
): number {
  const { stencil, targets, free } = props;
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
  let positions: ISubdivisionLimitPositions = props.positions;
  let next: ISubdivisionLimitPositions = props.scratch;
  const tolerance: number =
    SOLVE_SUBDIVISION_LIMIT_TOLERANCE * Math.max(extent, Number.MIN_VALUE);
  for (let k: number = 0; k < 3 * count; ++k) {
    positions[k] = targets[k]!;
    next[k] = targets[k]!;
  }
  let residual: number = 0;
  for (
    let iteration: number = 0;
    iteration <= SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS;
    ++iteration
  ) {
    residual = 0;
    for (let i: number = 0; i < count; ++i) {
      if (free[i] === 0) continue;
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (
        let k: number = stencil.offsets[i]!;
        k < stencil.offsets[i + 1]!;
        ++k
      ) {
        const j: number = stencil.indices[k]!;
        const w: number = stencil.weights[k]!;
        x += w * positions[3 * j]!;
        y += w * positions[3 * j + 1]!;
        z += w * positions[3 * j + 2]!;
      }
      const dx: number = targets[3 * i]! - x;
      const dy: number = targets[3 * i + 1]! - y;
      const dz: number = targets[3 * i + 2]! - z;
      residual = Math.max(residual, Math.hypot(dx, dy, dz));
      next[3 * i] = positions[3 * i]! + dx;
      next[3 * i + 1] = positions[3 * i + 1]! + dy;
      next[3 * i + 2] = positions[3 * i + 2]! + dz;
    }
    // Measure the returned controls after the last permitted update as well.
    if (
      residual <= tolerance ||
      iteration === SOLVE_SUBDIVISION_LIMIT_MAX_ITERATIONS
    )
      break;
    const swap: ISubdivisionLimitPositions = positions;
    positions = next;
    next = swap;
  }
  // the converged sweep read `positions`; the caller's buffer receives it
  if (positions !== props.positions)
    for (let k: number = 0; k < 3 * count; ++k)
      props.positions[k] = positions[k]!;
  return residual;
}
