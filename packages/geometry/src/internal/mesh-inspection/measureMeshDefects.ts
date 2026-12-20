import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";
import type {
  IAutoMovieMeasureMeshDefects,
  IAutoMovieMeshDefect,
} from "@automovie/interface";

import { DEGENERATE } from "./DEGENERATE";
import { SLIVER } from "./SLIVER";
import { SOUND } from "./SOUND";
import { aspectOf } from "./aspectOf";
import { edgeKindOf } from "./edgeKindOf";
import { intern } from "./intern";
import { weldCells } from "./weldCells";

export function measureMeshDefects(
  mesh: IAutoMovieMeasureMeshDefects.IMesh,
  options?: IAutoMovieMeasureMeshDefects.IOptions,
): IAutoMovieMeshDefect[] {
  /*
   * Flat xyz buffer, read in place.
   */
  const positions: ArrayLike<number> = mesh.positions;

  /*
   * Triangle corners, or null when every three vertices are one triangle.
   */
  const indices: ArrayLike<number> | null = mesh.indices;

  /*
   * Lattice cells per unit of length.
   */
  const weld: number = options?.weld ?? AutoMovieGeometryMeshWeldGrid;

  /*
   * Aspect limit, or undefined when slivers are not asked about.
   */
  const sliver: number | undefined = options?.sliver;

  // Refuse malformed buffers and options before anything is allocated.
  if (positions.length % 3 !== 0)
    throw new Error(
      `measureAutoMovieMeshDefects: positions hold ${positions.length} components, not whole xyz triples`,
    );

  /*
   * Vertices in the position buffer.
   */
  const vertexCount: number = positions.length / 3;

  /*
   * Triangle corners in the index run, or in the position run for a non-indexed
   * list.
   */
  const cornerCount: number = indices === null ? vertexCount : indices.length;
  if (cornerCount % 3 !== 0)
    throw new Error(
      `measureAutoMovieMeshDefects: ${cornerCount} triangle corners are not in threes`,
    );
  if (weld <= 0)
    throw new Error(
      `measureAutoMovieMeshDefects: weld ${weld} is not a positive cell count`,
    );
  if (sliver !== undefined && sliver <= 0)
    throw new Error(
      `measureAutoMovieMeshDefects: sliver limit ${sliver} is not a positive aspect`,
    );

  // Every packed key is at most `vertexCount * vertexCount - 1`, so the keys are exact integers only while that square is a safe integer.
  if (vertexCount * vertexCount > Number.MAX_SAFE_INTEGER)
    throw new Error(
      `measureAutoMovieMeshDefects: ${vertexCount} vertices exceed the 94906265 that edge keys stay exact for`,
    );

  /*
   * The stored vertex index at a corner slot, which for a non-indexed list is
   * the slot itself.
   */
  function vertexAt(slot: number): number {
    return indices === null ? slot : indices[slot]!;
  }

  /*
   * Welded corner id of every vertex.
   */
  const cellOf: Int32Array = weldCells(positions, vertexCount, weld);

  /*
   * Triangles in the measured run.
   */
  const triangleCount: number = cornerCount / 3;

  /*
   * Shape state per triangle: `SOUND`, `DEGENERATE` or `SLIVER`.
   */
  const shape: Uint8Array = new Uint8Array(triangleCount);

  /*
   * Per corner slot, the ordinal of the edge leaving that corner; unread for a
   * degenerate triangle.
   */
  const edgeOf: Int32Array = new Int32Array(cornerCount);

  /*
   * Edge ordinal by packed pair of welded ids, lower id first.
   */
  const edges: Map<number, number> = new Map();

  /*
   * Per edge ordinal, how many triangles use the edge.
   */
  const uses: number[] = [];

  /*
   * Per edge ordinal, how many of those uses run from the lower welded id to
   * the higher.
   */
  const forward: number[] = [];

  /*
   * The current triangle's stored vertex indices, reused across triangles.
   */
  const corner: [number, number, number] = [0, 0, 0];

  /*
   * The current triangle's welded ids, reused across triangles.
   */
  const cell: [number, number, number] = [0, 0, 0];

  // Census: classify each triangle's shape and count every edge's uses and directions.
  for (let triangle: number = 0; triangle < triangleCount; ++triangle) {
    for (let k: number = 0; k < 3; ++k) {
      /*
       * Stored vertex index of this corner, admitted before it addresses a
       * buffer.
       */
      const vertex: number = vertexAt(3 * triangle + k);
      if (vertex < 0 || vertex >= vertexCount)
        throw new Error(
          `measureAutoMovieMeshDefects: index ${vertex} at corner ${3 * triangle + k} is not one of the ${vertexCount} vertices`,
        );
      corner[k] = vertex;
      cell[k] = cellOf[vertex]!;
    }

    // Two corners in one cell leave no triangle and no edge between them, so the triangle stays out of the edge table.
    if (cell[0] === cell[1] || cell[1] === cell[2] || cell[2] === cell[0]) {
      shape[triangle] = DEGENERATE;
      continue;
    }
    for (let k: number = 0; k < 3; ++k) {
      /*
       * Welded id the edge leaves.
       */
      const from: number = cell[k]!;

      /*
       * Welded id the edge reaches.
       */
      const to: number = cell[(k + 1) % 3]!;

      /*
       * Ordinal of the undirected edge, new when it equals the count so far.
       */
      const edge: number = intern(
        edges,
        Math.min(from, to) * vertexCount + Math.max(from, to),
      );
      if (edge === uses.length) {
        uses.push(0);
        forward.push(0);
      }
      uses[edge] = uses[edge]! + 1;
      if (from < to) forward[edge] = forward[edge]! + 1;
      edgeOf[3 * triangle + k] = edge;
    }
    if (
      sliver !== undefined &&
      aspectOf(positions, corner[0], corner[1], corner[2]) > sliver
    )
      shape[triangle] = SLIVER;
  }

  /*
   * The located defects, in the documented order.
   */
  const defects: IAutoMovieMeshDefect[] = [];

  /*
   * Per edge ordinal, 1 once its first using triangle is reached, so a
   * defective edge is listed there only.
   */
  const listed: Uint8Array = new Uint8Array(uses.length);

  // Emission: walking triangles in ascending order puts every defect at its first carrying triangle.
  for (let triangle: number = 0; triangle < triangleCount; ++triangle) {
    /*
     * First corner slot of this triangle.
     */
    const base: number = 3 * triangle;
    if (shape[triangle] !== SOUND)
      defects.push({
        kind: shape[triangle] === DEGENERATE ? "degenerate" : "sliver",
        vertices: [vertexAt(base), vertexAt(base + 1), vertexAt(base + 2)],
      });
    if (shape[triangle] === DEGENERATE) continue;
    for (let k: number = 0; k < 3; ++k) {
      /*
       * Ordinal of the edge leaving corner `k`.
       */
      const edge: number = edgeOf[base + k]!;
      if (listed[edge] === 1) continue;
      listed[edge] = 1;

      /*
       * The edge's defect class, or null for a sound edge.
       */
      const kind: IAutoMovieMeshDefect.Kind | null = edgeKindOf(
        uses[edge]!,
        forward[edge]!,
      );
      if (kind === null) continue;

      // The first using triangle names the edge's two ends by its own stored indices and traversal.
      defects.push({
        kind,
        vertices: [vertexAt(base + k), vertexAt(base + ((k + 1) % 3))],
      });
    }
  }
  return defects;
}
