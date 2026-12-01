import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/*
 * Prepare a rig for a bone's own convention, by the bone's index, or the rig's
 * fallback.
 */
export function prepareReadJointConvention(
  rig: IPreparedSkeletonRig,
): (bone: number) => IPreparedJointConvention {
  return (bone: number): IPreparedJointConvention =>
    rig.conventions[bone] ?? rig.fallback;
}
