import type { IAutoMovieMeshQueryHierarchyBranch } from "./IAutoMovieMeshQueryHierarchyBranch";
import type { IAutoMovieMeshQueryHierarchyLeaf } from "./IAutoMovieMeshQueryHierarchyLeaf";

/**
 * A median box hierarchy shared by nearest-feature and candidate queries.
 *
 * Each node encloses its descendant geometry in one XYZ metre frame. Box
 * distance is a lower bound for its descendants. A leaf contains entries by
 * reference and a branch contains the two median partitions. Dispatch on `type`
 * to distinguish a leaf from a branch.
 *
 * Building chooses the widest node axis, breaking width ties in XYZ order, then
 * sorts by centre. Equal centres retain their order entering that split.
 * Refitting creates new bounds and nodes with the same partition membership.
 */
export type IAutoMovieMeshQueryHierarchy<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
> = IAutoMovieMeshQueryHierarchyLeaf<T> | IAutoMovieMeshQueryHierarchyBranch<T>;

/** Data and callback contracts shared by the MeshQueryHierarchy operations. */
export namespace IAutoMovieMeshQueryHierarchy {
  /**
   * What the hierarchy reads from an entry: its actual enclosing box and the
   * centre that orders it for the initial median split. A refit replaces the
   * entry and its bounds while keeping the original partition membership.
   */
  export interface IEntry {
    /** Componentwise XYZ minimum of the entry's actual geometry, in metres. */
    low: number[];

    /** Componentwise XYZ maximum of the entry's actual geometry, in metres. */
    high: number[];

    /** Finite XYZ point used for partitioning when a new hierarchy is built. */
    centre: number[];
  }
}
