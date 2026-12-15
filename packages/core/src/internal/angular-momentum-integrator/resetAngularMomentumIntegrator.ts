import type { AutoMovieCorePhysicalAngularMomentumIntegrator } from "../../physics/dynamics/AutoMovieCorePhysicalAngularMomentumIntegrator";

/** Clear the stuck flag and keep the integral (reference reset() l.50-53). */
export function resetAngularMomentumIntegrator(
  state: Readonly<AutoMovieCorePhysicalAngularMomentumIntegrator.IState>,
): AutoMovieCorePhysicalAngularMomentumIntegrator.IState {
  return { stuck: false, integral: { ...state.integral } };
}
