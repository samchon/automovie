import type { IDivideCells as internalIDivideCells } from "../internal/tetrahedron-division/IDivideCells";
import { divideCellsByEdge as internalDivideCellsByEdge } from "../internal/tetrahedron-division/divideCellsByEdge";

/** Division of a volume of tetrahedra along the surface that a moving edge sweeps through it. */
export namespace AutoMovieGeometryTetrahedronDivisionOperations {
  export type IDivideCells = internalIDivideCells;
  export namespace IDivideCells {
    export type IDivided = internalIDivideCells.IDivided;
  }
  /** Lay the way of an edge within one step into the tetrahedra as faces, without parting them. */
  export const divideCellsByEdge = internalDivideCellsByEdge;
}
