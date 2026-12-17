import type { IMotionObservation } from "./IMotionObservation";
import type { IMotionResources } from "./IMotionResources";

/**
 * Versions parallel to the ordered projections. Null means the guard was
 * false. Undefined means a reached access has insufficient evidence.
 */
export interface IMotionBoundResources {
  readonly resources: IMotionResources;
  readonly reads: readonly (IMotionObservation | null | undefined)[];
  readonly writes: readonly (IMotionObservation | null | undefined)[];
  /** At least one observation is unknown or the operation is a barrier. */
  readonly conservative: boolean;
}
