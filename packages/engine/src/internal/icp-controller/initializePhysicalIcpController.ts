import type { AutoMovieEnginePhysicalIcpController } from "../../physics/AutoMovieEnginePhysicalIcpController";
import { resetAngularMomentumIntegrator } from "../angular-momentum-integrator/resetAngularMomentumIntegrator";

export function initializePhysicalIcpController(state: Readonly<AutoMovieEnginePhysicalIcpController.IState>): AutoMovieEnginePhysicalIcpController.IState {
  return {
    copDelta: { ...state.copDelta },
    cmpDelta: { ...state.cmpDelta },
    integrator: resetAngularMomentumIntegrator(
      state.integrator,
    ),
    ignoreRateLimit: true,
    failures: state.failures,
  };
}
