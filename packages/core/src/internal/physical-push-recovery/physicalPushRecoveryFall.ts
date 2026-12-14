import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/AutoMovieCorePhysicalPushRecovery";

export function physicalPushRecoveryFall(state: Readonly<AutoMovieCorePhysicalPushRecovery.IState>): AutoMovieCorePhysicalPushRecovery.IState {
  return { ...state, fall: true };
}
