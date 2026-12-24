import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IPreparedRigJoint } from "../kinematics/forward-kinematics/IPreparedRigJoint";

export interface IEditBinding {
  readonly bone: AutoMovieHumanoidBone;
  readonly joint: IPreparedRigJoint;
  readonly demanded: boolean;
}

