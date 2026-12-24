import type { IAutoMovieJointPose } from "./IAutoMovieJointPose";

/**
 * What `AutoMovieGeometryRigOperations.prepareClampJointToSkeleton` gives: the clamp of
 * each joint into the range that its bone states.
 */
export namespace IAutoMovieClampPose {
  /** A one-joint clamp under a skeleton, with its angle-taking form. */
  export interface IJoints {
    /**
     * Clamp one joint into its bone's range.
     *
     * @param joint The joint, clinical degrees.
     * @returns The joint in range; an unconstrained joint by identity.
     */
    (joint: IAutoMovieJointPose): IAutoMovieJointPose;

    /**
     * The record `(joint)` gives for a joint of these values.
     *
     * @param bone The bone.
     * @param flexion Its flexion, degrees, or null at rest.
     * @param abduction Its abduction, degrees, or null at rest.
     * @param twist Its twist, degrees, or null at rest.
     * @returns The joint in range.
     */
    values(
      bone: string,
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ): IAutoMovieJointPose;
  }
}
