import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";

export function physicalPushRecoveryReset(state: Readonly<AutoMovieEnginePhysicalPushRecovery.IState>): AutoMovieEnginePhysicalPushRecovery.IState {
  return { ...state, recovering: false, fall: false };
}
