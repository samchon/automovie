import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/*
 * Types and the forward kinematics of QuadrupedWorldPose.
 */
/**
 * The bone carrying each non-bone part and each contact.
 */
export interface IQuadrupedWorldPoseCarriers {
  /**
   * Carrier bone of each part at its place; none for a bone part.
   */
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[];

  /**
   * Carrier bone of each contact at its place.
   */
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
}
