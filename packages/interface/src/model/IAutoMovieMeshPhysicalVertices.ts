import type { IAutoMovieMeshPhysicalSource } from "./IAutoMovieMeshPhysicalSource";

/**
 * Physical source correspondence of a mesh, aligned with its render vertices.
 *
 * A numeric entry in `vertices` references a point of `sources`; `null` keeps
 * position welding. The table survives composition, and its indices carry no
 * physical meaning. A producer owns incidence and must rebind newly created
 * vertices. It supplies topology, not geometry-validity exemptions.
 */
export interface IAutoMovieMeshPhysicalVertices {
  /** Source points referenced by `vertices`. */
  sources: IAutoMovieMeshPhysicalSource[];

  /**
   * Per render vertex, an index into the points of `sources` or `null` for
   * position welding. The points are counted through every entry, so an entry
   * with a `count` takes that many indices.
   */
  vertices: (number | null)[];
}
