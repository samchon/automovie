import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A limb of the body's support pattern.
 *
 * Carries the joint its chain starts at and its endpoint at a bone pose.
 */
export interface IPhysicalSpanPosePlacedLimb {
  limb: NonNullable<
    NonNullable<
      IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
    >["pattern"]
  >["limbs"][number];
  joint: IAutoMoviePhysicalJoint | undefined;
  endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
