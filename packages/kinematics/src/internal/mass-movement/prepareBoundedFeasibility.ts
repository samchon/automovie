import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

/**
 * Prepare a closure-owned bounded-support feasibility, projection, and directional solver.
 *
 * Returns a callable single-point feasibility check carrying reusable CSC scatter plans and
 * prepared sparse factorizations for projection and outlining across consecutive samples with
 * identical contact sparsity.
 */
export function prepareBoundedFeasibility(): IBoundedSupportSolver {
  return prepareBoundedSupportSolver();
}
