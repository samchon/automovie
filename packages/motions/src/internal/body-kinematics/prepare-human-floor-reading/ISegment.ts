import type { IShape } from "./IShape";

/**
 * A collider segment: its bone's index, the bearing parts that bear through it
 * and each of its shapes' support candidates, none for a hull.
 */
export interface ISegment {
  bears: readonly number[];
  shapes: readonly IShape[];
}
