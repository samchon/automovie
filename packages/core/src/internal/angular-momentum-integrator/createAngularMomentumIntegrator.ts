import type { AutoMovieCorePhysicalAngularMomentumIntegrator } from "../../physics/dynamics/AutoMovieCorePhysicalAngularMomentumIntegrator";

/** Create an integrator, not stuck and with a zero integral (l.35-48). */
export function createAngularMomentumIntegrator(): AutoMovieCorePhysicalAngularMomentumIntegrator.IState {
  return { stuck: false, integral: { x: 0, y: 0 } };
}
