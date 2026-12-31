import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";

/** Layout metadata for one elevator door leaf, in shares of the clear door width. */
export interface IElevatorLeafSpec {
  readonly id: AutoMovieArchetypeElevator.Leaf;
  readonly from: number;
  readonly width: number;
  readonly travel: number;
  readonly sign: 1 | -1;
  readonly layer: number;
}
