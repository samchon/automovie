import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Render the feasible range or authored alternatives in a structured refusal. */
export function describeArchetypeFeasibility(feasible: AutoMovieArchetypeRefusal.Feasible): string {
  if (feasible.kind === "alternatives")
    return feasible.values.length === 0 ? "none" : feasible.values.join(", ");
  const unit: string = feasible.unit === "" ? "" : ` ${feasible.unit}`;
  if (feasible.minimum !== null && feasible.maximum !== null)
    return `${feasible.minimum} to ${feasible.maximum}${unit}`;
  if (feasible.minimum !== null) return `at least ${feasible.minimum}${unit}`;
  if (feasible.maximum !== null) return `at most ${feasible.maximum}${unit}`;
  return `any${unit}`;
}
