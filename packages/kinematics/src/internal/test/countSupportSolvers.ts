import { countPrograms } from "./countPrograms";
import { watchHost } from "./watchHost";

/**
 * Count bounded support solvers and the sparse programs they prepare and solve.
 *
 * Each solver attaches its projection and directional search to its feasibility
 * function in one assignment, even when it never constructs a sparse program.
 */
export function countSupportSolvers<T>(act: () => T): countPrograms.ICounted<T> & { readonly solvers: number } {
  const { value, calls } = watchHost(Object, "assign", () => countPrograms(act));
  const solvers: number = calls.filter(([target, additions]) =>
    typeof target === "function" &&
    typeof additions === "object" && additions !== null &&
    "project" in additions && "search" in additions,
  ).length;
  return { ...value, solvers };
}
