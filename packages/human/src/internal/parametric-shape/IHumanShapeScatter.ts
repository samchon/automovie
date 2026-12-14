/**
 * One sparse rest-position scatter over the fixed master topology: the
 * output of the analytic evaluator and the shape half of the payload the
 * render side's rest-shape update consumes.
 *
 * `positions` packs the new rest positions in metres, three per covered
 * vertex, aligned with `vertices`. Vertices the evaluator does not serve —
 * unmapped owners and relief-window interiors — are absent; their master
 * rest positions stand unchanged during an interactive drag. The scatter is
 * indexed by master vertex index, the same indirection the render surface's
 * per-piece source-vertex maps consume.
 */
export interface IHumanShapeScatter {
  /** Covered master vertex indices, ascending. */
  vertices: Uint32Array;

  /** New rest positions aligned with `vertices`, metres, packed xyz. */
  positions: Float64Array;
}
