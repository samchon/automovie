import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * Borrow the immutable tensor factor of an issued instant. Undefined preserves
 * the principal path for foreign, released or non-SPD instants.
 */
export function airborneInstantFactor(
  instant: IAirborneOwnedInstant,
): physicalInertiaFactor.IPrepared | undefined {
  return instant.shape?.factor ?? undefined;
}
