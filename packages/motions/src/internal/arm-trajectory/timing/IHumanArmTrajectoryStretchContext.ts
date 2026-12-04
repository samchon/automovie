import {
  prepareHumanArmTrajectoryContext,
} from "../../../posture/internal/prepareHumanArmTrajectoryContext";

/**
 * The context builder the solve reads every refinement's problem with.
 */
export type IHumanArmTrajectoryStretchContext = ReturnType<typeof prepareHumanArmTrajectoryContext>;
