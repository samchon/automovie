import type { IHullSegmentVertex } from "./IHullSegmentVertex";

/** Fixed support references and barycentric weights, in projection order. */
export interface IHullSegmentSimplex {
  size: number;
  vertices: IHullSegmentVertex[];
  weights: number[];
}
