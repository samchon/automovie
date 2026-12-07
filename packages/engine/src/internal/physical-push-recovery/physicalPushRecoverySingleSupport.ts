import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD } from "./PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD";

export function physicalPushRecoverySingleSupport(input: AutoMovieEnginePhysicalPushRecovery.ISingleSupportInput): AutoMovieEnginePhysicalPushRecovery.IState {
  return {
    ...input.state,
    large:
      Math.hypot(
        input.desired.x - input.capture.x,
        input.desired.y - input.capture.y,
      ) > PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD,
  };
}
