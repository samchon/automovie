import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  preparePhysicalJointPoint,
} from "../physical-shape-reads/preparePhysicalJointPoint";

export interface IPhysicalSupportRootDropLimb {
  bone: string;
  endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  reached: boolean;
  path: readonly ReturnType<
    typeof preparePhysicalJointPoint
  >[];
}
