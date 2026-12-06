import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysicalSwingReference,
} from "../../physics/AutoMovieEnginePhysicalSwingReference";

export interface ITrackPhysicalBalanceTargetsFadingItem {
  swing: IAutoMovieStepPlanner.IStep;
  chain: IAutoMoviePhysicalJoint[];
  actual: Record<string, IAutoMovieRigidTransform>;
  compute: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.prepareCompute>;
}
