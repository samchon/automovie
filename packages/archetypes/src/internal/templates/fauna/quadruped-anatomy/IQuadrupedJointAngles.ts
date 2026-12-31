import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";

/**
 * The limb joints whose flexion goniometry measures as included angles. The table
 * of an animal's joints says what it borrows for a joint that is left out.
 */
export interface IQuadrupedJointAngles {
  /** The shoulder, between the spine of the scapula and the humerus. */
  shoulder?: IQuadrupedIncludedAngles;

  /** The elbow, between the humerus and the radius. */
  elbow: IQuadrupedIncludedAngles;

  /** The carpus, between the radius and the fore cannon. */
  carpus: IQuadrupedIncludedAngles;

  /** The fore fetlock, between the fore cannon and the pastern. */
  foreFetlock?: IQuadrupedIncludedAngles;

  /** The stifle, between the femur and the tibia. */
  stifle: IQuadrupedIncludedAngles;

  /** The tarsus, between the tibia and the hind cannon. */
  tarsus: IQuadrupedIncludedAngles;

  /** The hind fetlock, between the hind cannon and the pastern. */
  hindFetlock?: IQuadrupedIncludedAngles;
}
