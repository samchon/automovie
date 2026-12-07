import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";

export function physicalPushRecoveryFall(state: Readonly<AutoMovieEnginePhysicalPushRecovery.IState>): AutoMovieEnginePhysicalPushRecovery.IState {
  return { ...state, fall: true };
}
