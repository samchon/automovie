import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";

/** Computes the speed and time scale for a query at a given height. */
export function scaleQuadrupedGaitArchetype(
  species: AutoMovieArchetypeQuadrupedGait.ClockSource,
  withers: number,
): number {
  if (species.table.scaling === "absolute") return 1;
  return Math.sqrt(withers / species.table.reference);
}
