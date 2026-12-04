import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";

/**
 * A coordinate's hard range, as the context holds it.
 */
export type Bound = IHumanArmTrajectoryModelContext["bounds"][number][number];
