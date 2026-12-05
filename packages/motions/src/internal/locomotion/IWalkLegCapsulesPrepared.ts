import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import type { IWalkLegCapsulesCapsule } from "./IWalkLegCapsulesCapsule";
import type { IWalkLegCapsulesLeg } from "./IWalkLegCapsulesLeg";
import type { IWalkLegCapsulesPair } from "./IWalkLegCapsulesPair";

/*
 * The legs' geometry the clearance reads (`walkLegClearance`): one body's
 * leg-collider preparation (each segment's bounding capsule at rest, the tangle
 * model's indices and readable probes, the toes' rest offsets and the collider
 * placement readers), a leg's bones as posed, and the least distance between
 * two segments.
 */

/**
 * One body's leg-collider geometry, prepared by the owner of a clearance
 * search (`prepare`).
 */
export interface IWalkLegCapsulesPrepared {
  /**
   * The tangle audit's model of the body
   * (`IAutoMovieMotionHumanBody.tangle`).
   */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /**
   * Each leg segment's bounding capsule at rest (`ICapsule`), by its bone's
   * index.
   */
  capsules: readonly (IWalkLegCapsulesCapsule | undefined)[];

  /**
   * The left leg's segments and placement.
   */
  left: IWalkLegCapsulesLeg;

  /**
   * The right leg's segments and placement.
   */
  right: IWalkLegCapsulesLeg;

  /**
   * The probes the audit reads between a left and a right segment, by their
   * places in the legs' segments; none where the audit has no such part.
   */
  pairs: readonly (readonly IWalkLegCapsulesPair[])[];
}
