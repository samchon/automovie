import { PLANAR_EDGE_STRIDE } from "./PLANAR_EDGE_STRIDE";

/** The two vertices of an edge that `planarEdgeKey` numbered. */
export function planarEdgeEnds(edge: number): [from: number, to: number] {
  return [Math.floor(edge / PLANAR_EDGE_STRIDE), edge % PLANAR_EDGE_STRIDE];
}
