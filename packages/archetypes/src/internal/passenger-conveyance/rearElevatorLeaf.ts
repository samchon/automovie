import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** The name that a leaf of a lift's front door has in the same door at the rear. */
export function rearElevatorLeaf(
  leaf: AutoMovieArchetypeElevator.Leaf,
): AutoMovieArchetypeElevator.RearLeaf {
  return `rear${leaf.charAt(0).toUpperCase()}${leaf.slice(1)}` as AutoMovieArchetypeElevator.RearLeaf;
}
