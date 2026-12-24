import { reduceMesh } from "../../internal/mesh-reduction/reduceMesh";

/** Draw a dense surface with fewer of its own vertices. */
export namespace AutoMovieGeometryMeshReduction {
  /** The kept part of a mesh. */
  export interface IReduced {
    /** Source vertex of each kept one, in the source's order. */
    readonly vertices: number[];
    /** Kept vertices of each face, three per face. */
    readonly indices: number[];
  }

  /**
   * Take away vertices while the surface stays within an error.
   *
   * No vertex moves, so the reduced mesh follows any deformation of the source when it
   * reads the places of its own vertices there. The ends of open edges all stay, and so
   * does a vertex that the reduced surface would leave by more than the error.
   *
   * @param positions Coordinate triples of a mesh without repeated vertices.
   * @param indices Vertex triples of its faces.
   * @param error Largest distance of a source vertex from the reduced surface, in the unit
   *   of the positions.
   */
  export function reduce(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    error: number,
  ): IReduced {
    const faces: number[] = reduceMesh(positions, indices, error);
    const slots: Int32Array = new Int32Array(positions.length / 3);
    for (const vertex of faces) slots[vertex] = 1;
    const vertices: number[] = [];
    for (const [vertex, stays] of slots.entries())
      if (stays) slots[vertex] = vertices.push(vertex) - 1;
    return { vertices, indices: faces.map((vertex) => slots[vertex]!) };
  }
}
