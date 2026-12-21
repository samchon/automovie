import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import {
  IAutoMovieMesh,
  type IAutoMovieResolvedPhysicalVertices,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieWeldMeshVertices,
} from "@automovie/interface";

const resolveMeshPhysicalVertices =
  AutoMovieGeometryMath.resolveMeshPhysicalVertices;
const weldMeshVertices = AutoMovieGeometryMath.weldMeshVertices;

/**
 * Append shared welded edge-incidence, winding and optional boundary findings.
 */
export function appendMeshTopology(
  mesh: IAutoMovieMesh,
  path: string,
  collector: IAutoMovieViolationAppendSink,
  expectClosed: boolean,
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
  if (vertexCount === 0) return;
  const rawIndices: number[] | null = mesh.indices;
  const indexCount: number =
    rawIndices === null ? vertexCount : rawIndices.length;
  if (indexCount % 3 !== 0) return;
  if (rawIndices !== null) {
    for (let i: number = 0; i < indexCount; ++i) {
      const idx: number = rawIndices[i]!;
      if (idx < 0 || idx >= vertexCount) return;
    }
  }

  // Coordinate collapse is independent of physical edge incidence.
  // Legacy coordinates determine welding on every evaluation. Explicit aliases
  // have already agreed on that grid, while separate contact points stay apart.
  // Coordinate-collapsed triangles remain redundant independently of identity.
  const coordinate: IAutoMovieWeldMeshVertices.IResult = weldMeshVertices(
    mesh.positions,
  );
  const { labels, vertices }: { labels: string[]; vertices: number[] } =
    physical ?? coordinate;
  const labelCount: number = labels.length;
  const firstEdge: Int32Array = new Int32Array(labelCount).fill(-1);
  let edgeCap: number = Math.max(16, Math.min(indexCount, labelCount * 3));
  let nextEdge: Int32Array = new Int32Array(edgeCap);
  let edgeLow: Int32Array = new Int32Array(edgeCap);
  let edgeHigh: Int32Array = new Int32Array(edgeCap);
  let fwdCount: Int32Array = new Int32Array(edgeCap);
  let revCount: Int32Array = new Int32Array(edgeCap);
  let edgeCount: number = 0;

  let dirCap: number = Math.max(32, Math.min(indexCount, edgeCap * 2));
  let dirEdge: Int32Array = new Int32Array(dirCap);
  let dirForward: Uint8Array = new Uint8Array(dirCap);
  let dirCount: number = 0;

  function recordEdge(from: number, to: number): void {
    const isForward: boolean = from < to;
    const low: number = isForward ? from : to;
    const high: number = isForward ? to : from;
    let found: number = -1;
    for (let e: number = firstEdge[low]!; e !== -1; e = nextEdge[e]!) {
      if (edgeHigh[e] === high) {
        found = e;
        break;
      }
    }
    if (found === -1) {
      if (edgeCount === edgeCap) {
        edgeCap *= 2;
        const nextN: Int32Array = new Int32Array(edgeCap);
        const nextL: Int32Array = new Int32Array(edgeCap);
        const nextH: Int32Array = new Int32Array(edgeCap);
        const nextF: Int32Array = new Int32Array(edgeCap);
        const nextR: Int32Array = new Int32Array(edgeCap);
        nextN.set(nextEdge);
        nextL.set(edgeLow);
        nextH.set(edgeHigh);
        nextF.set(fwdCount);
        nextR.set(revCount);
        nextEdge = nextN;
        edgeLow = nextL;
        edgeHigh = nextH;
        fwdCount = nextF;
        revCount = nextR;
      }
      found = edgeCount++;
      nextEdge[found] = firstEdge[low]!;
      firstEdge[low] = found;
      edgeLow[found] = low;
      edgeHigh[found] = high;
      fwdCount[found] = 0;
      revCount[found] = 0;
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

  const coordVerts: number[] = coordinate.vertices;
  for (let i: number = 0; i < indexCount; i += 3) {
    const i0: number = rawIndices === null ? i : rawIndices[i]!;
    const i1: number = rawIndices === null ? i + 1 : rawIndices[i + 1]!;
    const i2: number = rawIndices === null ? i + 2 : rawIndices[i + 2]!;
    const ga: number = coordVerts[i0]!;
    const gb: number = coordVerts[i1]!;
    const gc: number = coordVerts[i2]!;
    if (ga === gb || gb === gc || gc === ga) continue;
    const a: number = vertices[i0]!;
    const b: number = vertices[i1]!;
    const c: number = vertices[i2]!;
    recordEdge(a, b);
    recordEdge(b, c);
    recordEdge(c, a);
  }

  function labelEdge(low: number, high: number): string {
    const a: string = labels[low]!;
    const b: string = labels[high]!;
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
        `triangles adjacent on an edge must wind in opposite directions, but the directed edge (${labels[from]}|${labels[to]}) appears ${count} times (a flipped triangle)`,
        count,
      );
    }
  }

  if (expectClosed)
    for (let e: number = 0; e < edgeCount; ++e)
      if (fwdCount[e]! + revCount[e]! === 1) {
        const name: string = labelEdge(edgeLow[e]!, edgeHigh[e]!);
        collector.push(
          "topology",
          `${path}.indices`,
          `a closed mesh has every edge shared by 2 triangles, but the edge (${name}) is a boundary (open) edge`,
          name,
        );
      }
}
