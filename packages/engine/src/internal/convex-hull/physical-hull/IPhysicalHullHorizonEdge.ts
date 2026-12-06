import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";

/** An edge of a removed region, with the surviving triangle across it. */
export interface IPhysicalHullHorizonEdge {
  /** The edge's first point, in the removed triangle's winding. */
  from: number;

  /** The edge's second point. */
  to: number;

  /** The surviving triangle across the edge. */
  beyond: IPhysicalHullTriangle;

  /** Which of that triangle's edges this is. */
  side: number;
}
