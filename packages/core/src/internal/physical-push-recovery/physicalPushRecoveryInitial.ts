import type { AutoMovieCorePhysicalPushRecovery } from "../../physics/AutoMovieCorePhysicalPushRecovery";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";

export function physicalPushRecoveryInitial(): AutoMovieCorePhysicalPushRecovery.IState {
  return {
    recovering: false,
    fall: false,
    safe: setGlitchFilter(false),
    large: false,
  };
}
