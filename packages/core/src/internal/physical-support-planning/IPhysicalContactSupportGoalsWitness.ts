import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPhysicalContactSupportGoalsWitness {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
