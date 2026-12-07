import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "../../physics/AutoMovieEnginePhysicalAngularMomentumIntegrator";

/** Clear the stuck flag and keep the integral (reference reset() l.50-53). */
export function resetAngularMomentumIntegrator(
  state: Readonly<AutoMovieEnginePhysicalAngularMomentumIntegrator.IState>,
): AutoMovieEnginePhysicalAngularMomentumIntegrator.IState {
  return { stuck: false, integral: { ...state.integral } };
}
