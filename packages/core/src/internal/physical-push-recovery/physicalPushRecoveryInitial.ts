import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/dynamics/AutoMovieCorePhysicalPushRecovery";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";

export function physicalPushRecoveryInitial(): AutoMovieCorePhysicalPushRecovery.IState {
  return {
    recovering: false,
    fall: false,
    safe: setGlitchFilter(false),
    large: false,
  };
}
