import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

export function buildSubdivisionTopology(
  vertexCount: number,
  faceOffsets: number[],
  faceVertices: number[],
  sharpnessOf: (a: number, b: number) => number,
): IAutoMovieSubdivisionTopology {
  const faceCount: number = faceOffsets.length - 1;
  const cornerCount: number = faceVertices.length;
  const cornerFaces: number[] = new Array<number>(cornerCount);
  const cornerEdges: number[] = new Array<number>(cornerCount);
  const firstEdge: Int32Array = new Int32Array(vertexCount).fill(-1);
  const nextEdge: Int32Array = new Int32Array(cornerCount);
  const edgeOther: Int32Array = new Int32Array(cornerCount);
  const edgeVertices: number[] = [];
  const edgeCorners: number[] = [];
  let edgeCount: number = 0;

  for (let face: number = 0; face < faceCount; ++face) {
    const start: number = faceOffsets[face]!;
    const end: number = faceOffsets[face + 1]!;
    for (let c: number = start; c < end; ++c) {
      cornerFaces[c] = face;
      const a: number = faceVertices[c]!;
      const b: number = faceVertices[c + 1 < end ? c + 1 : start]!;
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      let found: number = -1;
      for (let e: number = firstEdge[lo]!; e !== -1; e = nextEdge[e]!) {
        if (edgeOther[e] === hi) {
          found = e;
          break;
        }
      }
      if (found === -1) {
        const e: number = edgeCount++;
        nextEdge[e] = firstEdge[lo]!;
        firstEdge[lo] = e;
        edgeOther[e] = hi;
        cornerEdges[c] = e;
        edgeVertices.push(a, b);
        edgeCorners.push(c, -1);
        continue;
      }
      const first: number = cornerFaces[edgeCorners[found * 2]!]!;
      if (edgeCorners[found * 2 + 1] !== -1)
        throw new Error(
          `subdivision cage edge ${a}-${b} belongs to more than two faces`,
        );
      if (edgeVertices[found * 2] === a)
        throw new Error(
          `subdivision cage faces ${first} and ${face} traverse edge ${a}-${b} in the same direction`,
        );
      edgeCorners[found * 2 + 1] = c;
      cornerEdges[c] = found;
    }
  }

  const edgeSharpness: number[] = new Array<number>(edgeCount);
  for (let e: number = 0; e < edgeCount; ++e)
    edgeSharpness[e] =
      edgeCorners[e * 2 + 1] === -1
        ? 10
        : sharpnessOf(edgeVertices[e * 2]!, edgeVertices[e * 2 + 1]!);

  const vertexStarts: Int32Array = new Int32Array(vertexCount + 1);
  for (let c: number = 0; c < cornerCount; ++c)
    vertexStarts[faceVertices[c]! +
      1] =
      vertexStarts[faceVertices[c]! +
      1]! + 1;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (vertexStarts[v + 1] === 0)
      throw new Error(`subdivision cage vertex ${v} belongs to no face`);
    vertexStarts[v + 1] = vertexStarts[v + 1]! + vertexStarts[v]!;
  }
  const vertexCorners: Int32Array = new Int32Array(cornerCount);
  const filled: Int32Array = vertexStarts.slice(0, vertexCount);
  for (let c: number = 0; c < cornerCount; ++c) {
    const v: number = faceVertices[c]!;
    const slot: number = filled[v]!;
    filled[v] = slot + 1;
    vertexCorners[slot] = c;
  }

  const fanEdgeOffsets: number[] = new Array<number>(vertexCount + 1);
  const fanEdges: number[] = new Array<number>(edgeCount * 2);
  const fanCornerOffsets: number[] = new Array<number>(vertexCount + 1);
  const fanCorners: number[] = new Array<number>(cornerCount);
  fanEdgeOffsets[0] = 0;
  fanCornerOffsets[0] = 0;
  let fanEdgeCursor: number = 0;
  let fanCornerCursor: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    const vBegin: number = vertexStarts[v]!;
    const vEnd: number = vertexStarts[v + 1]!;
    let start: number = vertexCorners[vBegin]!;
    let boundaries: number = 0;
    for (let at: number = vBegin; at < vEnd; ++at) {
      const c: number = vertexCorners[at]!;
      if (edgeCorners[cornerEdges[c]! * 2 + 1] === -1) {
        if (boundaries++ === 0) start = c;
      }
    }
    const total: number = vEnd - vBegin;
    let visited: number = 0;
    let corner: number = start;
    while (true) {
      if (visited === total || boundaries > 1)
        throw new Error(
          `subdivision cage vertex ${v} joins more than one fan of faces`,
        );
      fanCorners[fanCornerCursor++] = corner;
      fanEdges[fanEdgeCursor++] = cornerEdges[corner]!;
      ++visited;
      const cf: number = cornerFaces[corner]!;
      const fStart: number = faceOffsets[cf]!;
      const before: number =
        corner > fStart ? corner - 1 : faceOffsets[cf + 1]! - 1;
      const entering: number = cornerEdges[before]!;
      const opposite: number =
        edgeCorners[entering * 2] === before
          ? edgeCorners[entering * 2 + 1]!
          : edgeCorners[entering * 2]!;
      if (opposite === -1) {
        if (boundaries === 0)
          throw new Error(
            `subdivision cage vertex ${v} joins more than one fan of faces`,
          );
        fanEdges[fanEdgeCursor++] = entering;
        break;
      }
      if (opposite === start) break;
      corner = opposite;
    }
    if (visited !== total)
      throw new Error(
        `subdivision cage vertex ${v} joins more than one fan of faces`,
      );
    fanEdgeOffsets[v + 1] = fanEdgeCursor;
    fanCornerOffsets[v + 1] = fanCornerCursor;
  }
  return {
    vertexCount,
    faceOffsets,
    faceVertices,
    cornerFaces,
    cornerEdges,
    edgeVertices,
    edgeCorners,
    edgeSharpness,
    fanEdgeOffsets,
    fanEdges,
    fanCornerOffsets,
    fanCorners,
  };
}
