import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";

/** Rename a front door leaf id to its matching rear door leaf id. */
export function rearElevatorLeafId(
  leaf: AutoMovieArchetypeElevator.Leaf,
): AutoMovieArchetypeElevator.RearLeaf {
  return `rear${leaf.charAt(0).toUpperCase()}${leaf.slice(1)}` as AutoMovieArchetypeElevator.RearLeaf;
}
