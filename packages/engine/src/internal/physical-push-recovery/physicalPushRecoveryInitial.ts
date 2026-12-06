import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { setGlitchFilter } from "../glitch-filter/setGlitchFilter";

export function physicalPushRecoveryInitial(): AutoMovieEnginePhysicalPushRecovery.IState {
  return {
    recovering: false,
    fall: false,
    safe: setGlitchFilter(false),
    large: false,
  };
}
