import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ILinearizePhysicalSeparationWitness {
  pointA: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  pointB: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  difference: IAutoMovieVector3;
}
