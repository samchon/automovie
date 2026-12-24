import type { IAutoMovieMeshQueryBudget } from "./IAutoMovieMeshQueryBudget";
import type { IAutoMovieMeshSeparationAttachment } from "./IAutoMovieMeshSeparationAttachment";

/**
 * Required clearance and caller-owned budget, with an optional region where the
 * two surfaces may touch and an optional registration for a touching fan root.
 */
export interface IAutoMovieMeshSeparationOptions {
  /**
   * Nonnegative finite separation target in resident-frame metres. At zero, any
   * proved positive separation suffices away from admitted attachment
   * supports.
   *
   * @minimum 0
   */
  clearance: number;

  /**
   * Mutable shared work budget spent in place by this query. Exhaustion throws
   * when more work is needed.
   *
   * A zero counter is admitted. The next attempted spend throws. A later proof
   * or attachment validation failure can occur after work has already been
   * charged.
   */
  budget: IAutoMovieMeshQueryBudget;

  /**
   * Original ordinals of the resident triangles where the feature is meant to
   * touch: under a button sewn on, around the root of a horn or a branch. The
   * query leaves them out for any feature and any clearance, and measures
   * against every other triangle as before. Its result says nothing about the
   * gap to the region itself.
   */
  contact?: readonly number[];

  /**
   * Optional root seat and support metadata for a three-vertex fan at zero
   * requested clearance. Omission applies strict separation to every resident
   * triangle.
   */
  attachment?: IAutoMovieMeshSeparationAttachment;
}
