import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** A fixed parent pose whose shape query is prepared once. */
export interface IAutoMovieProjectileFirstContactStaticShapePose {
  /** Discriminator of a fixed pose. */
  type: "static";

  /** The fixed parent pose in world metres. */
  pose: IAutoMovieRigidTransform;
}
