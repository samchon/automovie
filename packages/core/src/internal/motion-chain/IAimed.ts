import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IAimRay } from "./IAimRay";

export interface IAimed {
  ray: (tip: IAutoMovieRigidTransform) => IAimRay;
  read: (
    parent: IAutoMovieRigidTransform,
    rotations: readonly IAutoMovieQuaternion[],
  ) => IAimRay;
}
