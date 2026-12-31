import type { ILoftArrangement } from "./ILoftArrangement";

/** Tells where a part of a tree stands alone. */
export interface ILoftClearance {
  readonly part: ILoftArrangement.IPart;
  /**
   * Bound the distance to the part up to which nothing else can change its reading.
   *
   * It holds for every point of the closed ball about a point in the frame of the tree. A
   * reading of the part there that is no greater in size is the reading of the whole
   * tree. Negative where another part can reach the ball at any distance.
   */
  readonly allow: (x: number, y: number, z: number, reach: number) => number;
}
