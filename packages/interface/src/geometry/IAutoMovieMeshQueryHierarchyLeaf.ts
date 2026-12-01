import type { IAutoMovieMeshQueryHierarchy } from "./IAutoMovieMeshQueryHierarchy";

/**
 * A terminal node holding at most twelve entries, or every entry when the
 * input had no more than twelve.
 */
export interface IAutoMovieMeshQueryHierarchyLeaf<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
> {
  /** Discriminator of a terminal node. */
  type: "leaf";

  /** XYZ minima over the entries, all positive infinity for an empty leaf. */
  low: number[];

  /** XYZ maxima over the entries, all negative infinity for an empty leaf. */
  high: number[];

  /** Current entries by reference, in the original leaf order after refit. */
  triangles: T[];
}
