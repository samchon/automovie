import type { IRigidCarrierSample } from "./IRigidCarrierSample";

export interface IRigidCarrier {
  /** The producer's clock pair and domains, given by {@link bind}. */
  readonly sample?: IRigidCarrierSample;
}
