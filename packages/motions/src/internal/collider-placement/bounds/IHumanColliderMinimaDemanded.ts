import type { IPreparedHumanColliderSegmentMinimum as IPreparedSegment } from "./IPreparedHumanColliderSegmentMinimum";

/**
 * A demanded segment, its bone's place in the posed list and its groups.
 */
export interface IHumanColliderMinimaDemanded extends IPreparedSegment {
  groups: readonly number[];
}
