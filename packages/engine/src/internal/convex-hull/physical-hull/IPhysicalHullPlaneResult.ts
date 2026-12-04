import type { IPhysicalHullPlaneFace } from "./IPhysicalHullPlaneFace";

/*
 * The faces of one hull.
 */
export interface IPhysicalHullPlaneResult {
  /*
   * Each face's first triple of point indices, consecutively, in face order.
   */
  triples: number[];

  /*
   * The faces, in the order of their triples.
   */
  faces: IPhysicalHullPlaneFace[];
}
