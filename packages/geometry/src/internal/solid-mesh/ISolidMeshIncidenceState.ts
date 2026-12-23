
import type { ISolidMeshIncidenceHalfedge } from "./ISolidMeshIncidenceHalfedge";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";

/**
 * Halfedges of a split constraint graph and the boundary walks they form.
 *
 * Walks run in order of their smallest incidence and each lists from it, so an
 * inserted segment can replace only the walks it changes.
 */
export interface ISolidMeshIncidenceState {
  /** Two opposite incidences per segment, in segment order. */
  halves: ISolidMeshIncidenceHalfedge[];

  /** Each vertex's outgoing incidences in counterclockwise order. */
  around: Map<number, number[]>;

  /** Successor of each incidence along the boundary on its left. */
  next: number[];

  /** Boundary walks. */
  walks: IAutoMovieSolidMeshIncidence.IWalk[];

  /** Smallest incidence of each walk, ascending. */
  starts: number[];
}
