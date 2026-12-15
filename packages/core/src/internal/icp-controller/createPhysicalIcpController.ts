import type { AutoMovieCorePhysicalIcpController } from "../../physics/solver/AutoMovieCorePhysicalIcpController";
import { createAngularMomentumIntegrator } from "../angular-momentum-integrator/createAngularMomentumIntegrator";

export function createPhysicalIcpController(): AutoMovieCorePhysicalIcpController.IState {
  return {
    copDelta: { x: 0, y: 0 },
    cmpDelta: { x: 0, y: 0 },
    integrator: createAngularMomentumIntegrator(),
    ignoreRateLimit: false,
    failures: 0,
  };
}
