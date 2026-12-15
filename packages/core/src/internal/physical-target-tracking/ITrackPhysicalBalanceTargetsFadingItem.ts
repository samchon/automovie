import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type {
  AutoMovieCorePhysicalSwingReference,
} from "../../physics/dynamics/AutoMovieCorePhysicalSwingReference";

export interface ITrackPhysicalBalanceTargetsFadingItem {
  swing: IAutoMovieStepPlanner.IStep;
  chain: IAutoMoviePhysicalJoint[];
  actual: Record<string, IAutoMovieRigidTransform>;
  compute: ReturnType<typeof AutoMovieCorePhysicalSwingReference.prepareCompute>;
}
