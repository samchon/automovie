import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IResolvePhysicalSupportRedundancyWitness {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
