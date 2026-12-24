/**
 * The bounded cost a planting recipe and its cluster add to a shot.
 *
 * Every field is derived from the records alone, so a production can be refused
 * for an unaffordable green wall before a single branch is grown.
 */
export interface IAutoMoviePlantingBudget {
  /** Identity of the measured recipe. */
  domain: string;

  /**
   * Full-tree branch-count upper bound before growth-stage or pruning
   * omissions.
   */
  worstCaseBranches: number;

  /**
   * Upper bound on the organs of all kinds, from the full unpruned tree and
   * maximum length jitter, or `0` for a recipe without any; this is not the exact
   * count for one seed.
   *
   * Derived from the densities and the branching law rather than read off
   * {@link maxOrgans}: a cap is what the recipe promises not to exceed, not what
   * it costs, and a bare winter branch that reported its cap would hand a
   * render budget a bill for what nobody grows.
   */
  worstCaseOrgans: number;

  /** Declared branch cap. */
  maxBranches: number;

  /** Declared organ cap. */
  maxOrgans: number;

  /** Cluster members requested, or `1` when the recipe stands alone. */
  members: number;

  /** {@link worstCaseBranches} over every member. */
  worstCaseBranchInstances: number;

  /** {@link worstCaseOrgans} over every member. */
  worstCaseOrganInstances: number;
}
