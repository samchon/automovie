import type { IHumanGroupPlacedEdge } from "./IHumanGroupPlacedEdge";

/** One participant pair staged for admission. */
export interface IHumanGroupPairPhases {
  /** The first member's participant slot. */
  i: number;

  /** The second member's participant slot, after `i`. */
  j: number;

  /** The pair's own contact links, in declaration order. */
  edges: readonly IHumanGroupPlacedEdge[];

  /** The pair's phase instants; `undefined` for a fixed pair. */
  boundaries: readonly number[] | undefined;
}
