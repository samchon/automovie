import { intern } from "./intern";

/*
 * Welded corner id of every vertex: vertices whose three rounded lattice
 * indices agree share one id, numbered from zero in first-seen order.
 *
 * Each axis interns its lattice index to an ordinal below the vertex count,
 * then the xy pair and the cell are interned from two such ordinals packed as
 * `first * vertexCount + second`. Both factors are below the vertex count, so
 * distinct pairs never share a key. A `Map` treats `-0` and `0` as one key, so
 * a coordinate that rounds to negative zero welds with zero.
 * Parameter positions: Flat xyz buffer.
 * Parameter vertexCount: Vertices in it, whose square is a safe integer.
 * Parameter weld: Lattice cells per unit of length, positive and finite.
 * Returns: One id per vertex.
 */
export function weldCells(
  positions: ArrayLike<number>,
  vertexCount: number,
  weld: number,
): Int32Array {
  /*
   * The result, one welded id per vertex.
   */
  const cellOf: Int32Array = new Int32Array(vertexCount);

  /*
   * Ordinal by lattice index, one table per axis.
   */
  const axes: [Map<number, number>, Map<number, number>, Map<number, number>] =
    [new Map(), new Map(), new Map()];

  /*
   * Ordinal by packed x and y ordinals.
   */
  const pairs: Map<number, number> = new Map();

  /*
   * Welded id by packed pair ordinal and z ordinal.
   */
  const cells: Map<number, number> = new Map();

  /*
   * The current vertex's three axis ordinals, reused across vertices.
   */
  const ordinal: [number, number, number] = [0, 0, 0];
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    for (let axis: number = 0; axis < 3; ++axis) {
      /*
       * Nearest whole cell along this axis.
       */
      const coordinate: number = positions[3 * vertex + axis]!;
      const lattice: number = Math.round(coordinate * weld);
      // Scaling to the weld lattice can overflow a finite coordinate.
      if (Math.abs(lattice) === Infinity)
        throw new Error(
          `measureAutoMovieMeshDefects: vertex ${vertex} has no lattice cell`,
        );
      ordinal[axis] = intern(axes[axis]!, lattice);
    }
    cellOf[vertex] = intern(
      cells,
      intern(pairs, ordinal[0] * vertexCount + ordinal[1]) * vertexCount +
        ordinal[2],
    );
  }
  return cellOf;
}
