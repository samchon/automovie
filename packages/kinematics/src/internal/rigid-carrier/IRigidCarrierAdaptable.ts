import type { IRigidCarrierAdapted } from "./IRigidCarrierAdapted";

export interface IRigidCarrierAdaptable {
  /** The adapted readers and domains, given by {@link adapt}. */
  readonly adapted?: IRigidCarrierAdapted;
}
