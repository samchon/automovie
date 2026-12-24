import type { IQuadrupedIncludedAngles } from "./IQuadrupedIncludedAngles";

/** The limb joints whose flexion goniometry measures as included angles. */
export interface IQuadrupedJointAngles {
  /**
   * The shoulder, between the spine of the scapula and the humerus; absent, the
   * dm_control dog's upper arm range bounds it.
   */
  shoulder?: IQuadrupedIncludedAngles;

  /** The elbow, between the humerus and the radius. */
  elbow: IQuadrupedIncludedAngles;

  /** The carpus, between the radius and the fore cannon. */
  carpus: IQuadrupedIncludedAngles;

  /** The fore fetlock; absent, the dm_control dog's finger range bounds it. */
  foreFetlock?: IQuadrupedIncludedAngles;

  /** The stifle, between the femur and the tibia. */
  stifle: IQuadrupedIncludedAngles;

  /** The tarsus, between the tibia and the hind cannon. */
  tarsus: IQuadrupedIncludedAngles;

  /** The hind fetlock; absent, the dm_control dog's toe range bounds it. */
  hindFetlock?: IQuadrupedIncludedAngles;
}
