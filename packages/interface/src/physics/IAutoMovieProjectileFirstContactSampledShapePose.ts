import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";

/** An opaque pose reader with no continuous motion knowledge. */
export interface IAutoMovieProjectileFirstContactSampledShapePose {
  /** Discriminator of an opaque pose reader. */
  type: "sampled";

  /** Read the parent pose at this launch-relative second. */
  at(seconds: number): IAutoMovieRigidTransform;
}
