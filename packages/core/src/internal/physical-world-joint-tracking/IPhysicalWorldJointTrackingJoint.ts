import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { AutoMovieCorePhysicalStanceJointTarget } from "../../physics/AutoMovieCorePhysicalStanceJointTarget";
import type { AutoMovieCorePhysics } from "../../physics/AutoMovieCorePhysics";
import type { AutoMovieCoreXpbdJoint } from "../../physics/AutoMovieCoreXpbdJoint";
import type { IPhysicalWorldJointTrackingRole } from "./IPhysicalWorldJointTrackingRole";

/** A tracked joint, its roles in the pattern, its reference and its motor. */
export interface IPhysicalWorldJointTrackingJoint {
  joint: IAutoMoviePhysicalJoint;
  native: AutoMovieCoreXpbdJoint;
  roles: readonly IPhysicalWorldJointTrackingRole[];
  reference: ReturnType<
    typeof AutoMovieCorePhysicalStanceJointTarget.prepareCompute
  >;
  configure: ReturnType<
    typeof AutoMovieCorePhysics.prepareConfigurePhysicalJointMotor
  >;
}
