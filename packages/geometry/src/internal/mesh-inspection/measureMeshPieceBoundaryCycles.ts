import type { IMeshPieceEdge } from "./IMeshPieceEdge";

/**
 * Walk the oriented one-use edges of a consistently wound manifold piece.
 * Each boundary vertex has one successor under these premises. The source
 * corner on that outgoing edge names the vertex even at an attribute seam.
 *
 * Positions are absent from the walk. The prepared cycles can read deformed
 * vertices without letting new spatial contacts change material identity.
 *
 * References: PositionBasedDynamics `IndexedFaceMesh::buildNeighbors`,
 * aa62c44f0d43956452e1f960a40333ec2d6d3ea5, and Geometry Central's
 * boundary loop traversal, https://geometry-central.net/surface/surface_mesh/boundaries/.
 */
export function measureMeshPieceBoundaryCycles(
  edges: readonly IMeshPieceEdge[],
  source: (triangle: number, vertex: number) => number,
): number[][] {
  const outgoing: Map<number, IMeshPieceEdge> = new Map();
  for (const edge of edges)
    if (edge.uses.length === 1)
      outgoing.set(edge.forward[0] ? edge.low : edge.high, edge);

  const cycles: number[][] = [];
  for (const start of outgoing.keys()) {
    const cycle: number[] = [];
    let vertex: number = start;
    do {
      const edge: IMeshPieceEdge = outgoing.get(vertex)!;
      outgoing.delete(vertex);
      cycle.push(source(edge.uses[0]!, vertex));
      vertex = edge.forward[0] ? edge.high : edge.low;
    } while (vertex !== start);
    cycles.push(cycle);
  }
  return cycles;
}
