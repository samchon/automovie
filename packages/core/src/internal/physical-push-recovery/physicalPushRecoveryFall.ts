import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";

export function physicalPushRecoveryFall(
  state: Readonly<AutoMovieCorePhysicalPushRecovery.IState>,
): AutoMovieCorePhysicalPushRecovery.IState {
  return { ...state, fall: true };
}
