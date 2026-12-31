import {
  IAutoMovieMesh,
  type IAutoMovieResolvedPhysicalVertices,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { pointLabel } from "../mesh-topology/physicalMeshPartition/pointLabel";
import { weldMeshVertices } from "../mesh-topology/physicalMeshPartition/weldMeshVertices";

const resolveMeshPhysicalVertices =
  AutoMovieGeometryMath.resolveMeshPhysicalVertices;

/**
 * Append shared welded edge-incidence, winding and optional boundary findings.
 */
export function appendMeshTopology(
  mesh: IAutoMovieMesh,
  path: string,
  collector: IAutoMovieViolationAppendSink,
  expectClosed: boolean,
  eligible?: boolean,
): void {
  let physical: IAutoMovieResolvedPhysicalVertices | undefined;
  if (mesh.physicalVertices !== undefined) {
    try {
      physical = resolveMeshPhysicalVertices(mesh);
    } catch (error: unknown) {
      collector.push(
        "topology",
        `${path}.physicalVertices`,
        String(error),
        mesh.physicalVertices,
      );
      return;
    }
  }
  const vertexCount: number = mesh.positions.length / 3;
  if (eligible === false || vertexCount === 0 || !Number.isInteger(vertexCount)) return;
  const rawIndices: ArrayLike<number> | null = mesh.indices;
  const indexCount: number =
    rawIndices === null ? vertexCount : rawIndices.length;
  if (indexCount % 3 !== 0) return;
  if (rawIndices !== null && eligible === undefined) {
    for (let i: number = 0; i < indexCount; ++i) {
      const idx: number = rawIndices[i]!;
      if (!Number.isInteger(idx) || idx < 0 || idx >= vertexCount) return;
    }
  }

  // Coordinate collapse is independent of physical edge incidence.
  // Coordinates determine welding on every evaluation. Explicit aliases
  // already stand at one point, while separate contact points stay apart.
  // Coordinate-collapsed triangles remain redundant independently of identity.
  // Skip eager string label allocation; format coordinate labels lazily only
  // when an actual topology violation is reported.
  const coordinate: IAutoMovieWeldMeshVertices.IResult = weldMeshVertices(
    mesh.positions,
    true,
  );
  const coordVerts: number[] = coordinate.vertices;
  let coordUnique: number = 0;
  for (let v: number = 0; v < coordVerts.length; ++v) {
    const id: number = coordVerts[v]!;
    if (id >= coordUnique) coordUnique = id + 1;
  }
  const vertices: number[] =
    physical !== undefined ? physical.vertices : coordVerts;
  const labelCount: number =
    physical !== undefined ? physical.labels.length : coordUnique;
  let edgeCap: number = Math.max(16, Math.min(indexCount, labelCount * 3));
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let fwdCount: Int32Array = new Int32Array(edgeCap);
  let revCount: Int32Array = new Int32Array(edgeCap);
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

  let dirCap: number = Math.max(32, Math.min(indexCount, edgeCap * 2));
  let dirEdge: Int32Array = new Int32Array(dirCap);
  let dirForward: Uint8Array = new Uint8Array(dirCap);
  let dirCount: number = 0;

  function recordEdge(from: number, to: number): void {
    const isForward: boolean = from < to;
    const low: number = isForward ? from : to;
    const high: number = isForward ? to : from;
    let found: number = -1;
    let slot: number =
      (Math.imul(low, 2654435761) ^ Math.imul(high, 2246822519)) & tableMask;
    for (;;) {
      const e: number = slots[slot]!;
      if (e === -1) break;
      if (edgeLow[e] === low && edgeHigh[e] === high) {
        found = e;
        break;
      }
      slot = (slot + 1) & tableMask;
    }
    if (found === -1) {
      if (edgeCount === edgeCap) {
        edgeCap *= 2;
        const nextL: Int32Array = new Int32Array(edgeCap);
        const nextH: Int32Array = new Int32Array(edgeCap);
        const nextF: Int32Array = new Int32Array(edgeCap);
        const nextR: Int32Array = new Int32Array(edgeCap);
        nextL.set(edgeLow);
        nextH.set(edgeHigh);
        nextF.set(fwdCount);
        nextR.set(revCount);
        edgeLow = nextL;
        edgeHigh = nextH;
        fwdCount = nextF;
        revCount = nextR;
      }
      found = edgeCount++;
      edgeLow[found] = low;
      edgeHigh[found] = high;
      fwdCount[found] = 0;
      revCount[found] = 0;
      slots[slot] = found;
      if (edgeCount * 2 >= tableCap) rehash();
    }
    if (isForward) {
      const prev: number = fwdCount[found]!;
      fwdCount[found] = prev + 1;
      if (prev === 0) {
        if (dirCount === dirCap) {
          dirCap *= 2;
          const nextDE: Int32Array = new Int32Array(dirCap);
          const nextDF: Uint8Array = new Uint8Array(dirCap);
          nextDE.set(dirEdge);
          nextDF.set(dirForward);
          dirEdge = nextDE;
          dirForward = nextDF;
        }
        dirEdge[dirCount] = found;
        dirForward[dirCount] = 1;
        ++dirCount;
      }
    } else {
      const prev: number = revCount[found]!;
      revCount[found] = prev + 1;
      if (prev === 0) {
        if (dirCount === dirCap) {
          dirCap *= 2;
          const nextDE: Int32Array = new Int32Array(dirCap);
          const nextDF: Uint8Array = new Uint8Array(dirCap);
          nextDE.set(dirEdge);
          nextDF.set(dirForward);
          dirEdge = nextDE;
          dirForward = nextDF;
        }
        dirEdge[dirCount] = found;
        dirForward[dirCount] = 0;
        ++dirCount;
      }
    }
  }

  for (let i: number = 0; i < indexCount; i += 3) {
    const i0: number = rawIndices === null ? i : rawIndices[i]!;
    const i1: number = rawIndices === null ? i + 1 : rawIndices[i + 1]!;
    const i2: number = rawIndices === null ? i + 2 : rawIndices[i + 2]!;
    const ga: number = coordVerts[i0]!;
    const gb: number = coordVerts[i1]!;
    const gc: number = coordVerts[i2]!;
    // A mutable index buffer may have changed since validation.
    if (ga === undefined || gb === undefined || gc === undefined) return;
    if (ga === gb || gb === gc || gc === ga) continue;
    const a: number = vertices[i0]!;
    const b: number = vertices[i1]!;
    const c: number = vertices[i2]!;
    recordEdge(a, b);
    recordEdge(b, c);
    recordEdge(c, a);
  }

  let firstCoordVertex: Int32Array | null = null;
  function labelOf(id: number): string {
    if (physical !== undefined) return physical.labels[id]!;
    if (firstCoordVertex === null) {
      firstCoordVertex = new Int32Array(coordUnique).fill(-1);
      for (let v: number = 0; v < coordVerts.length; ++v) {
        const cid: number = coordVerts[v]!;
        if (firstCoordVertex[cid] === -1) firstCoordVertex[cid] = v;
      }
    }
    return pointLabel(mesh.positions, firstCoordVertex[id]!);
  }

  function labelEdge(low: number, high: number): string {
    const a: string = labelOf(low);
    const b: string = labelOf(high);
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }
  for (let e: number = 0; e < edgeCount; ++e) {
    const count: number = fwdCount[e]! + revCount[e]!;
    if (count > 2)
      collector.push(
        "topology",
        `${path}.indices`,
        `a 2-manifold mesh edge is shared by at most 2 triangles, but the edge (${labelEdge(edgeLow[e]!, edgeHigh[e]!)}) is shared by ${count}`,
        count,
      );
  }

  for (let d: number = 0; d < dirCount; ++d) {
    const e: number = dirEdge[d]!;
    const isFwd: boolean = dirForward[d] === 1;
    const count: number = isFwd ? fwdCount[e]! : revCount[e]!;
    if (count > 1) {
      const from: number = isFwd ? edgeLow[e]! : edgeHigh[e]!;
      const to: number = isFwd ? edgeHigh[e]! : edgeLow[e]!;
      collector.push(
        "topology",
        `${path}.indices`,
        `triangles adjacent on an edge must wind in opposite directions, but the directed edge (${labelOf(from)}|${labelOf(to)}) appears ${count} times (a flipped triangle)`,
        count,
      );
    }
  }

  if (expectClosed)
    for (let e: number = 0; e < edgeCount; ++e)
      if (fwdCount[e]! + (revCount[e]!) === 1) {
        const name: string = labelEdge(edgeLow[e]!, edgeHigh[e]!);
        collector.push(
          "topology",
          `${path}.indices`,
          `a closed mesh has every edge shared by 2 triangles, but the edge (${name}) is a boundary (open) edge`,
          name,
        );
      }
}
