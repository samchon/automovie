import type { AutoMovieEnginePhysicalIcpController } from "../../physics/AutoMovieEnginePhysicalIcpController";
import { createAngularMomentumIntegrator } from "../angular-momentum-integrator/createAngularMomentumIntegrator";

export function createPhysicalIcpController(): AutoMovieEnginePhysicalIcpController.IState {
  return {
    copDelta: { x: 0, y: 0 },
    cmpDelta: { x: 0, y: 0 },
    integrator: createAngularMomentumIntegrator(),
    ignoreRateLimit: false,
    failures: 0,
  };
}
