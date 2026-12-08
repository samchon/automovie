import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IResolvePhysicalSupportRedundancyWitness,
} from "./IResolvePhysicalSupportRedundancyWitness";

export interface IResolvePhysicalSupportRedundancyLimb {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  witnesses: readonly IResolvePhysicalSupportRedundancyWitness[];
}
