import type { ISoftClothEdge } from "./ISoftClothEdge";

/** Prepared stretch edges and fold constraints in cloth surface order. */
export interface IIndexedSoftClothTopology {
  triangles: [number, number, number][];
  edges: ISoftClothEdge[];
  bends: Int32Array<ArrayBuffer>;
  shortest: number;
}
