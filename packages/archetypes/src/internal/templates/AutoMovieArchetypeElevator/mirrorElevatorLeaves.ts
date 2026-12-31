import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";

/** Mirror a door leaf layout as seen from the opposite side of the doorway. */
export function mirrorElevatorLeaves(
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined,
): readonly AutoMovieArchetypeElevator.ILeaf[] | undefined {
  return leaves?.map(({ width, to }) => ({ width, to: to === "left" ? "right" as const : "left" as const })).reverse();
}
