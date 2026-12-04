import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

export function scaleQuadrupedGaitArchetype(species: AutoMovieArchetypeQuadrupedGait.ClockSource, withers: number): number {
  if (species.table.scaling === "absolute") return 1;
  return Math.sqrt(withers / species.table.reference);
}
