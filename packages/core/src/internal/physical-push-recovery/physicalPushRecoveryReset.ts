import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/AutoMovieCorePhysicalPushRecovery";

export function physicalPushRecoveryReset(state: Readonly<AutoMovieCorePhysicalPushRecovery.IState>): AutoMovieCorePhysicalPushRecovery.IState {
  return { ...state, recovering: false, fall: false };
}
