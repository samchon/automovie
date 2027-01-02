import type {
  IAutoMovieMeasureMeshDefects,
  IAutoMovieMeshDefect,
} from "@automovie/interface";

import { meshWeldDistance } from "../mesh-topology/meshWeldDistance";
import { weldPoints } from "../mesh-topology/weldPoints";
import { DEGENERATE } from "./DEGENERATE";
import { SLIVER } from "./SLIVER";
import { SOUND } from "./SOUND";
import { aspectOf } from "./aspectOf";
import { edgeKindOf } from "./edgeKindOf";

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
   * Distance within which two vertices are one corner.
   */
  const weld: number | undefined = options?.weld;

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
  const validWeld: boolean = weld === undefined || weld > 0;
  if (!validWeld)
    throw new Error(
      `measureAutoMovieMeshDefects: weld ${weld} is not a positive distance`,
    );
  const validSliver: boolean = sliver === undefined || sliver > 0;
  if (!validSliver)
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

  // A malformed final corner invalidates the entire census. Validate
  // the index stream once into a flat buffer before reading any positions or building topology.
  const validated: Uint32Array | null = indices === null ? null : new Uint32Array(cornerCount);
  if (indices !== null)
    for (let slot: number = 0; slot < cornerCount; ++slot) {
      const index: number = indices[slot]!;
      if (!Number.isInteger(index) || index < 0 || index >= vertexCount)
        throw new Error(
          `measureAutoMovieMeshDefects: index ${index} at corner ${slot} is not one of the ${vertexCount} vertices`,
        );
      validated![slot] = index;
    }

  /*
   * Welded corner id of every vertex.
   */
  const pointOf: Int32Array = weldPoints(
    positions,
    weld ?? meshWeldDistance(positions),
  );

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
   * Flat open-addressing hash table of undirected edges keyed by (low, high) welded ids.
   */
  let edgeCap: number = Math.max(16, Math.min(cornerCount, vertexCount * 3));
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let uses: Int32Array = new Int32Array(edgeCap);
  let forward: Int32Array = new Int32Array(edgeCap);
  let tableCap: number = 32;
  while (tableCap < edgeCap * 2) tableCap *= 2;
  let tableMask: number = tableCap - 1;
  let slots: Int32Array = new Int32Array(tableCap).fill(-1);
  let edgeCount: number = 0;

  function rehash(): void {
    tableCap *= 2;
    tableMask = tableCap - 1;
    slots = new Int32Array(tableCap).fill(-1);
    for (let e: number = 0; e < edgeCount; ++e) {
      let slot: number =
        (Math.imul(edgeLow[e]!, 2654435761) ^
          Math.imul(edgeHigh[e]!, 2246822519)) &
        tableMask;
      while (slots[slot] !== -1) slot = (slot + 1) & tableMask;
      slots[slot] = e;
    }
  }

  function internEdge(from: number, to: number): number {
    const low: number = from < to ? from : to;
    const high: number = from < to ? to : from;
    let slot: number =
      (Math.imul(low, 2654435761) ^ Math.imul(high, 2246822519)) & tableMask;
    for (;;) {
      const existing: number = slots[slot]!;
      if (existing === -1) break;
      if (edgeLow[existing] === low && edgeHigh[existing] === high) {
        uses[existing] = uses[existing]! + 1;
        if (from < to) forward[existing] = forward[existing]! + 1;
        return existing;
      }
      slot = (slot + 1) & tableMask;
    }
    if (edgeCount === edgeCap) {
      edgeCap *= 2;
      const nextL: Int32Array = new Int32Array(edgeCap);
      const nextH: Int32Array = new Int32Array(edgeCap);
      const nextU: Int32Array = new Int32Array(edgeCap);
      const nextF: Int32Array = new Int32Array(edgeCap);
      nextL.set(edgeLow);
      nextH.set(edgeHigh);
      nextU.set(uses);
      nextF.set(forward);
      edgeLow = nextL;
      edgeHigh = nextH;
      uses = nextU;
      forward = nextF;
    }
    const e: number = edgeCount++;
    edgeLow[e] = low;
    edgeHigh[e] = high;
    uses[e] = 1;
    forward[e] = from < to ? 1 : 0;
    slots[slot] = e;
    if (edgeCount * 2 >= tableCap) rehash();
    return e;
  }

  // Census: classify each triangle's shape and count every edge's uses and directions.
  for (let triangle: number = 0; triangle < triangleCount; ++triangle) {
    const base: number = 3 * triangle;
    const v0: number = validated === null ? base : validated[base]!;
    const v1: number = validated === null ? base + 1 : validated[base + 1]!;
    const v2: number = validated === null ? base + 2 : validated[base + 2]!;
    const c0: number = pointOf[v0]!;
    const c1: number = pointOf[v1]!;
    const c2: number = pointOf[v2]!;
    // Two corners at one point leave no triangle and no edge between them, so the triangle stays out of the edge table.
    if (c0 === c1 || c1 === c2 || c2 === c0) {
      shape[triangle] = DEGENERATE;
      continue;
    }
    edgeOf[base] = internEdge(c0, c1);
    edgeOf[base + 1] = internEdge(c1, c2);
    edgeOf[base + 2] = internEdge(c2, c0);
    if (sliver !== undefined && aspectOf(positions, v0, v1, v2) > sliver)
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
  const listed: Uint8Array = new Uint8Array(edgeCount);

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
