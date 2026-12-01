import type { IAirborneOwnedInstant } from "./IAirborneOwnedInstant";

/*
 * End an issued instant's numeric eligibility while leaving it readable.
 */
export function releaseAirborneInstant(instant: IAirborneOwnedInstant): void {
  if (instant.shape !== undefined) instant.shape.factor = undefined;
}
