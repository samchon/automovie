import { findStrayVertices } from "../../internal/mesh-reduction/findStrayVertices";
import { reduceMesh } from "../../internal/mesh-reduction/reduceMesh";

/**
 * Mean distance that a reduction starts from, as a share of the largest one. On the skin of
 * a body three rounds then do, where the whole takes nine for an eighth fewer faces.
 */
const MEAN: number = 0.7;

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
   * reads the places of its own vertices there. The ends of open edges all stay.
   *
   * The planes that rank the vertices tell the mean distance alone. So a vertex that the
   * reduced surface leaves by more than the error stays, and the rest is reduced again.
   *
   * @param positions Coordinate triples of a mesh without repeated vertices.
   * @param indices Vertex triples of its faces.
   * @param error Largest distance of a source vertex from the reduced surface, in the unit
   *   of the positions.
   */
  export function reduce(positions: ArrayLike<number>, indices: ArrayLike<number>, error: number): IReduced {
    const slots: Int32Array = new Int32Array(positions.length / 3);
    const used: Uint8Array = new Uint8Array(slots.length);
    for (let i: number = 0; i < indices.length; ++i) used[indices[i]!] = 1;
    const kept: number[] = [];
    let faces: number[];
    for (; ;) {
      faces = reduceMesh(positions, indices, MEAN * error, kept);
      // A vertex without a face is not on the source surface.
      const met: Uint8Array = used.map((own) => 1 - own);
      for (const vertex of faces) met[vertex] = 1;
      const strays: number[] = findStrayVertices(positions, faces, met, error);
      if (!strays.length) break;
      for (const vertex of strays) kept.push(vertex);
    }
    for (const vertex of faces) slots[vertex] = 1;
    const vertices: number[] = [];
    for (const [vertex, stays] of slots.entries()) if (stays) slots[vertex] = vertices.push(vertex) - 1;
    return { vertices, indices: faces.map((vertex) => slots[vertex]!) };
  }
}
