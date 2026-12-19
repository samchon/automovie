import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";

/**
 * The pool edge's construction sizes in metres: `slab` is FR 2.7's 0.04 m
 * starting platform top; the other sizes are staging estimates.
 */
export const POOL_EDGE_ESTIMATES: Readonly<AutoMovieArchetypePoolEdge.IEstimates> =
  {
    deck: 1,
    ledge: 0.1,
    slab: 0.04,
    recess: 0.1,
    grip: 0.03,
  };
