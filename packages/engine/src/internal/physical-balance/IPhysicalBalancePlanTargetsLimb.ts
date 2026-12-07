import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A planned limb's endpoint bone and its endpoint read from the bone's pose. */
export interface IPhysicalBalancePlanTargetsLimb {
  bone: string;
  endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
