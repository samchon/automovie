import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Measured standing pose carried into the opening step of a travel route. */
export interface ITravelEntry {
  readonly root: IAutoMovieRigidTransform;
  readonly ankles: Record<AutoMovieHumanSide, IAutoMovieRigidTransform>;
  readonly joints: readonly IAutoMovieJointPose[];
}
