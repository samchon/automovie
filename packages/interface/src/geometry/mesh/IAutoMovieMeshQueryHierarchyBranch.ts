import type { IAutoMovieMeshQueryHierarchy } from "./IAutoMovieMeshQueryHierarchy";

/**
 * An interior node whose two children preserve the original median split. A
 * refit updates all bounds without repartitioning by the current centres.
 */
export interface IAutoMovieMeshQueryHierarchyBranch<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
> {
  /** Discriminator of an interior node. */
  type: "branch";

  /** Componentwise XYZ minimum over every descendant entry. */
  low: number[];

  /** Componentwise XYZ maximum over every descendant entry. */
  high: number[];

  /** Current replacements for the original lower median half. */
  left: IAutoMovieMeshQueryHierarchy<T>;

  /** Current replacements for the original upper median half. */
  right: IAutoMovieMeshQueryHierarchy<T>;
}
