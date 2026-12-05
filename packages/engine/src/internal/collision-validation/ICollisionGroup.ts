import type { ICollisionRegion } from "./ICollisionRegion";

/**
 * One independent part or an explicitly managed group.
 */
export interface ICollisionGroup extends ICollisionRegion {
  /**
   * Narrower envelopes inside this group: null without refinement, undefined
   * until an external overlap needs them.
   */
  regions: ICollisionRegion[] | null | undefined;
}
