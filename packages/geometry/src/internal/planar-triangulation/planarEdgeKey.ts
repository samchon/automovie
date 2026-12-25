import { PLANAR_EDGE_STRIDE } from "./PLANAR_EDGE_STRIDE";

/** One number for the directed edge from one vertex to another. */
export function planarEdgeKey(from: number, to: number): number {
  return from * PLANAR_EDGE_STRIDE + to;
}
