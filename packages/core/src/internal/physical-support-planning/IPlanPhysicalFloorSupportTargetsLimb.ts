import type {
  IAutoMovieFootfallPattern,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IPlanPhysicalFloorSupportTargetsPatch,
} from "./IPlanPhysicalFloorSupportTargetsPatch";

export interface IPlanPhysicalFloorSupportTargetsLimb {
  limb: IAutoMovieFootfallPattern["limbs"][number];
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  patch: readonly IPlanPhysicalFloorSupportTargetsPatch[];
}
