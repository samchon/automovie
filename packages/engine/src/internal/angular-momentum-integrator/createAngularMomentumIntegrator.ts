import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "../../physics/AutoMovieEnginePhysicalAngularMomentumIntegrator";

/** Create an integrator, not stuck and with a zero integral (l.35-48). */
export function createAngularMomentumIntegrator(): AutoMovieEnginePhysicalAngularMomentumIntegrator.IState {
  return { stuck: false, integral: { x: 0, y: 0 } };
}
