import type { IRigidCarrier } from "./IRigidCarrier";
import type { RigidCarrierMotion } from "./RigidCarrierMotion";
import type { RigidCarrierPoint } from "./RigidCarrierPoint";

export interface IRigidCarrierBinding {
  /** Rigid carrier frame in world space. */
  readonly motion: RigidCarrierMotion & IRigidCarrier;
  /** Articulated material frame of a named carrier socket, in world space. */
  readonly point: RigidCarrierPoint;
}
