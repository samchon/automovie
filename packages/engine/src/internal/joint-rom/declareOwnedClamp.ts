import type { IClamp } from "./IClamp";
import type { IOwnedJointClamp } from "./IOwnedJointClamp";

/* Attach a fixed declaration to the exact callable it describes. */
export function declareOwnedClamp<Clamp extends IClamp>(
  clamp: Clamp,
  constraint: IOwnedJointClamp["constraint"],
): Clamp {
  // The declaration is the clamp's typed `owned` member (IClamp), assigned as
  // prepareClampPose assigns its members, not a hidden property.
  const owned: IOwnedJointClamp = Object.freeze({
    producer: clamp,
    constraint,
  });
  return Object.assign(clamp, { owned });
}
