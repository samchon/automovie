import type { IEdge } from "./IEdge";

/*
 * One directed triangle edge as a closed segment: welded start and end
 * identities, start point, end minus start, its squared length, and the welded
 * edge it lies on.
 */
export interface ITriangleSegment {
  from: number;
  to: number;
  point: number[];
  direction: number[];
  length2: number;
  edge: IEdge;
}
