import type { AutoMovieCorePhysicalIcpController } from "../../physics/solver/AutoMovieCorePhysicalIcpController";
import { resetAngularMomentumIntegrator } from "../angular-momentum-integrator/resetAngularMomentumIntegrator";

export function initializePhysicalIcpController(
  state: Readonly<AutoMovieCorePhysicalIcpController.IState>,
): AutoMovieCorePhysicalIcpController.IState {
  return {
    copDelta: { ...state.copDelta },
    cmpDelta: { ...state.cmpDelta },
    integrator: resetAngularMomentumIntegrator(state.integrator),
    ignoreRateLimit: true,
    failures: state.failures,
  };
}
