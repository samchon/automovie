import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  prepareSolvePhysicalChainTarget,
} from "../physical-joint-targets/prepareSolvePhysicalChainTarget";

export interface IPlanPhysicalSupportTargetsLimb {
  endpoint: string;
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  solve: ReturnType<
    typeof prepareSolvePhysicalChainTarget
  >;
}
