import type { AutoMovieCorePhysicalAngularMomentumIntegrator } from "../../physics/dynamics/AutoMovieCorePhysicalAngularMomentumIntegrator";

/**
 * Zulu's integrator gains (IHMC ZuluICPControllerParameters.java l.33-41 and
 * l.86-96; IntegratorGains.java l.7-9).
 */
export const ANGULAR_MOMENTUM_INTEGRATOR_ZULU: Readonly<AutoMovieCorePhysicalAngularMomentumIntegrator.IGains> =
  {
    smart: true,
    ki: 2.0,
    threshold: 0.06,
    leak: 1.0,
    maximum: Number.POSITIVE_INFINITY,
  };
