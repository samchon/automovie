import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Borrow the immutable tensor factor of an issued instant. Undefined preserves
 * the principal path for foreign, released or non-SPD instants.
 */
export function airborneInstantFactor(
  instant: IAirborneOwnedInstant,
): IPreparedPhysicalInertiaFactor | undefined {
  return instant.factor;
}
