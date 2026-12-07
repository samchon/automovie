import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysicalSwingReference,
} from "../../physics/AutoMovieEnginePhysicalSwingReference";
import type {
  ITrackPhysicalBalanceTargetsRigid,
} from "./ITrackPhysicalBalanceTargetsRigid";

export interface ITrackPhysicalBalanceTargetsLimb {
  limb: IAutoMovieFootfallPattern["limbs"][number];
  first: IAutoMoviePhysicalJoint | undefined;
  chain: IAutoMoviePhysicalJoint[];
  compute: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.prepareCompute>;
  pose: ReturnType<typeof AutoMovieEnginePhysicalSwingReference.preparePose>;
  rigids: readonly ITrackPhysicalBalanceTargetsRigid[];
}
