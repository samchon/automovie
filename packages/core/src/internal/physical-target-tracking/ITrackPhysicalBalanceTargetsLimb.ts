import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
} from "@automovie/interface";

import type {
  AutoMovieCorePhysicalSwingReference,
} from "../../physics/dynamics/AutoMovieCorePhysicalSwingReference";
import type {
  ITrackPhysicalBalanceTargetsRigid,
} from "./ITrackPhysicalBalanceTargetsRigid";

export interface ITrackPhysicalBalanceTargetsLimb {
  limb: IAutoMovieFootfallPattern["limbs"][number];
  first: IAutoMoviePhysicalJoint | undefined;
  chain: IAutoMoviePhysicalJoint[];
  compute: ReturnType<typeof AutoMovieCorePhysicalSwingReference.prepareCompute>;
  pose: ReturnType<typeof AutoMovieCorePhysicalSwingReference.preparePose>;
  rigids: readonly ITrackPhysicalBalanceTargetsRigid[];
}
