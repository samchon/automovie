import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { AutoMovieEnginePhysicalStanceJointTarget } from "../../physics/AutoMovieEnginePhysicalStanceJointTarget";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { IPhysicalWorldJointTrackingRole } from "./IPhysicalWorldJointTrackingRole";

/** A tracked joint, its roles in the pattern, its reference and its motor. */
export interface IPhysicalWorldJointTrackingJoint {
  joint: IAutoMoviePhysicalJoint;
  native: AutoMovieEngineXpbdJoint;
  roles: readonly IPhysicalWorldJointTrackingRole[];
  reference: ReturnType<
    typeof AutoMovieEnginePhysicalStanceJointTarget.prepareCompute
  >;
  configure: ReturnType<
    typeof AutoMovieEnginePhysics.prepareConfigurePhysicalJointMotor
  >;
}
