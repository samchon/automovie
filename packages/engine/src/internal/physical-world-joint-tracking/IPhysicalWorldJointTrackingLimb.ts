import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/** A pattern limb with its prepared recovery swing. */
export interface IPhysicalWorldJointTrackingLimb {
  /** The pattern limb's bone. */
  bone: string;

  /** The limb's prepared recovery swing. */
  swing: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing>;
}
