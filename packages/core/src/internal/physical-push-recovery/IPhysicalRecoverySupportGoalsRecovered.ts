import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieRigidTransform,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A recovering limb's bone and its support and swing readers. */
export interface IPhysicalRecoverySupportGoalsRecovered {
  /** The limb's endpoint bone. */
  bone: string;

  /** Read the limb's support point from its segment pose. */
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;

  /** Read the balance limb's support point, absent without one. */
  ownerPoint: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3) | undefined;

  /** Read the limb's lifted recovery swing, if any. */
  swingOf: (
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ) => IAutoMovieStepPlanner.IStep | undefined;
}
